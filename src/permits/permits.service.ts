import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PermitApplication, PermitStatus, Prisma } from '@prisma/client';
import { AiLimitError, AiService } from '../ai/ai.service';
import { publicCode } from '../common/codes';
import { PrismaService } from '../prisma/prisma.service';
import { assertOpenTenant } from '../tenants/open-tenant';
import { ConfirmDto, CreatePermitDto, DecisionDto, RespondDto } from './dto/permit.dto';
import { FILE_FIELDS, PermitFilesService, publicFile } from './files/permit-files.service';
import {
  runCheck,
  type CheckInput,
  type CheckResult,
  type Values,
} from './permit-check';
import { EXTRACTION_PROMPT, assignNumbers, doubtSkipped, findNumbers, readingTask, skippedNumbers } from './read-numbers';

const FINAL: PermitStatus[] = ['APPROVED', 'DECLINED'];
const MAX_MODEL_CHECKS_PER_TENANT = 12;

/** The DTO instance carries every optional field as undefined; those must not erase earlier numbers. */
const stated = (m: object | undefined) =>
  Object.fromEntries(Object.entries(m ?? {}).filter(([, v]) => v !== undefined));

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

@Injectable()
export class PermitsService {
  private readonly logger = new Logger(PermitsService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private files: PermitFilesService,
  ) {}

  // ── Applicant (public) ────────────────────────────────────────────────

  async submit(dto: CreatePermitDto) {
    await assertOpenTenant(this.prisma, dto.tenantId);
    const app = await this.prisma.permitApplication.create({
      data: {
        tenantId: dto.tenantId,
        reference: publicCode('MV'),
        applicantName: dto.applicantName,
        address: dto.address,
        proposal: dto.proposal,
        documents: [...new Set(dto.documents)],
        septic: dto.septic ?? false,
        condo: dto.condo ?? false,
        measurements: asJson({ ...dto.measurements }),
        events: { create: { type: 'SUBMITTED', actor: 'Applicant' } },
      },
    });
    await this.files.attach(app, dto.batch, dto.files);
    this.startCheck(app);
    return { reference: app.reference, status: app.status };
  }

  /** Public view by reference. Leaves out the applicant's name and ids. */
  async track(reference: string) {
    const app = await this.prisma.permitApplication.findUnique({
      where: { reference: reference.trim().toUpperCase() },
      include: { events: { orderBy: { createdAt: 'asc' } }, files: { select: FILE_FIELDS, orderBy: { createdAt: 'asc' } } },
    });
    if (!app) throw new NotFoundException('No application with this reference number');
    return {
      reference: app.reference,
      address: app.address,
      proposal: app.proposal,
      status: app.status,
      checkStatus: app.checkStatus,
      check: app.check,
      decisionNote: app.decisionNote,
      decidedAt: app.decidedAt,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      files: app.files.map(publicFile),
      events: app.events.map((e) => ({
        type: e.type,
        actor: e.actor,
        note: e.note,
        createdAt: e.createdAt,
      })),
    };
  }

  /** Applicant answers an information request; the file is checked again. */
  async respond(reference: string, dto: RespondDto) {
    const app = await this.prisma.permitApplication.findUnique({
      where: { reference: reference.trim().toUpperCase() },
    });
    if (!app) throw new NotFoundException('No application with this reference number');
    const changed = await this.prisma.permitApplication.updateMany({
      where: { id: app.id, status: 'INFO_REQUESTED' },
      data: {
        status: 'SUBMITTED',
        checkStatus: 'PENDING',
        documents: [...new Set([...app.documents, ...(dto.documents ?? [])])],
        measurements: asJson({ ...(app.measurements as object), ...stated(dto.measurements) }),
      },
    });
    if (!changed.count) {
      throw new ConflictException('The city has not asked for more information on this application');
    }
    const sent = await this.files.attach(app, dto.batch, dto.files);
    await this.prisma.permitEvent.create({
      data: { applicationId: app.id, type: 'RESPONDED', actor: 'Applicant', note: dto.message + (sent ? `\nFiles sent: ${sent}` : '') },
    });
    this.startCheck(await this.prisma.permitApplication.findUniqueOrThrow({ where: { id: app.id } }));
    return this.track(app.reference);
  }

  // ── Staff ─────────────────────────────────────────────────────────────

  list(tenantId: string) {
    return this.prisma.permitApplication.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async stats(tenantId: string) {
    const rows = await this.prisma.permitApplication.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: { _all: true },
    });
    const n = (s: PermitStatus) => rows.find((r) => r.status === s)?._count._all ?? 0;
    return {
      total: rows.reduce((sum, r) => sum + r._count._all, 0),
      awaiting: n('SUBMITTED'),
      infoRequested: n('INFO_REQUESTED'),
      decided: n('APPROVED') + n('DECLINED'),
    };
  }

  async get(tenantId: string, id: string) {
    const app = await this.prisma.permitApplication.findFirst({
      where: { id, tenantId },
      include: { events: { orderBy: { createdAt: 'asc' } }, files: { select: FILE_FIELDS, orderBy: { createdAt: 'asc' } } },
    });
    if (!app) throw new NotFoundException('Application not found');
    return { ...app, files: app.files.map((f) => ({ ...publicFile(f), mime: f.mime })) };
  }

  async decide(tenantId: string, id: string, userId: string, dto: DecisionDto) {
    await this.get(tenantId, id);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const actor = user?.name ?? 'City staff';
    // One statement, so two clerks cannot both decide the same file.
    const changed = await this.prisma.permitApplication.updateMany({
      where: { id, tenantId, status: { notIn: FINAL } },
      data: {
        status: dto.decision,
        decisionNote: dto.note,
        decidedBy: actor,
        decidedAt: new Date(),
      },
    });
    if (!changed.count) throw new ConflictException('A decision has already been made');
    await this.prisma.permitEvent.create({
      data: { applicationId: id, type: dto.decision, actor, note: dto.note },
    });
    return this.get(tenantId, id);
  }

  async recheck(tenantId: string, id: string) {
    const app = await this.get(tenantId, id);
    if (FINAL.includes(app.status)) throw new ConflictException('A decision has already been made');
    if (app.checkStatus === 'PENDING') return app;
    const updated = await this.prisma.permitApplication.update({
      where: { id },
      data: { checkStatus: 'PENDING' },
    });
    await this.files.retry(id);
    this.startCheck(updated);
    return this.get(tenantId, id);
  }

  /** A clerk says what a file is or which number is right. Plain code compares again; no model is asked. */
  async confirm(tenantId: string, id: string, userId: string, dto: ConfirmDto) {
    const app = await this.prisma.permitApplication.findFirst({ where: { id, tenantId } });
    if (!app) throw new NotFoundException('Application not found');
    if (FINAL.includes(app.status)) throw new ConflictException('A decision has already been made');
    if (app.checkStatus === 'PENDING') throw new ConflictException('The check is still running');
    for (const f of dto.files ?? []) await this.files.sort(tenantId, id, f.id, f.docId ?? null);
    const numbers = stated(dto.measurements);
    const confirmed = { ...(app.confirmed as object | null), ...numbers };
    const before = app.check as unknown as CheckResult | null;
    const input = { ...this.inputOf(app), confirmed, files: await this.files.forCheck(id) };
    const check = runCheck(input, before?.read ?? {}, { model: before?.model ?? null, summary: before?.summary ?? null });
    await this.prisma.permitApplication.update({ where: { id }, data: { confirmed: asJson(confirmed), check: asJson(check) } });
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const settled = [
      ...(dto.files?.length ? [`files looked at: ${dto.files.length}`] : []),
      ...check.rules.filter((r) => r.key in numbers).map((r) => `${r.rule.toLowerCase()}: ${r.proposed}`),
    ];
    if (settled.length) {
      await this.prisma.permitEvent.create({ data: { applicationId: id, type: 'CONFIRMED', actor: user?.name ?? 'City staff', note: settled.join('\n') } });
    }
    return this.get(tenantId, id);
  }

  private inputOf(app: PermitApplication): CheckInput {
    return {
      documents: app.documents,
      septic: app.septic,
      condo: app.condo,
      measurements: app.measurements as Values,
      confirmed: (app.confirmed as Values | null) ?? {},
      proposal: app.proposal,
    };
  }

  // ── Check ─────────────────────────────────────────────────────────────

  /** Runs after the response is sent; the client polls checkStatus. */
  private startCheck(app: PermitApplication): void {
    void this.check(app).catch((err: Error) =>
      this.logger.error(`Check of ${app.id} failed: ${err.message}`),
    );
  }

  async check(app: PermitApplication): Promise<void> {
    const input: CheckInput = { ...this.inputOf(app), files: await this.files.forCheck(app.id) };
    let status: 'DONE' | 'UNAVAILABLE' | 'LIMIT' = 'DONE';
    let result = runCheck(input);
    try {
      const used = await this.prisma.permitEvent.count({
        where: { type: 'CHECKED', application: { tenantId: app.tenantId } },
      });
      if (used >= MAX_MODEL_CHECKS_PER_TENANT) throw new AiLimitError('Tenant limit reached');
      const numbers = findNumbers(app.proposal);
      const reply = await this.ai.completeJson(EXTRACTION_PROMPT, readingTask(app.proposal, numbers));
      let labels = Array.isArray(reply.json.numbers) ? (reply.json.numbers as unknown[]) : [];
      let skipped = skippedNumbers(labels, numbers);
      if (skipped.length) {
        this.logger.warn(`${reply.provider} skipped ${skipped.length} of ${numbers.length} numbers for ${app.id}, asking again`);
        try {
          const again = await this.ai.completeJson(EXTRACTION_PROMPT, readingTask(app.proposal, numbers, skipped), reply.provider);
          // Only the missing numbers: the second answer cannot overrule the first.
          const wanted = new Set(skipped);
          if (Array.isArray(again.json.numbers)) {
            labels = labels.concat((again.json.numbers as { n?: unknown }[]).filter((r) => wanted.has(Number(r?.n))));
          }
        } catch (err) {
          this.logger.warn(`Second reading failed for ${app.id}: ${(err as Error).message}`);
        }
        skipped = skippedNumbers(labels, numbers);
      }
      if (numbers.length && skipped.length === numbers.length) throw new Error('The reply covers none of the numbers');
      const summary = reply.json.summary;
      result = runCheck(input, doubtSkipped(assignNumbers(labels, numbers), numbers, skipped), {
        model: `${reply.model} (${reply.provider})`,
        summary: typeof summary === 'string' ? summary.slice(0, 500) : null,
      });
    } catch (err) {
      status = err instanceof AiLimitError ? 'LIMIT' : 'UNAVAILABLE';
      this.logger.warn(`Model step skipped for ${app.id}: ${(err as Error).message}`);
    }
    await this.prisma.permitApplication.update({
      where: { id: app.id },
      data: { check: asJson(result), checkStatus: status },
    });
    await this.prisma.permitEvent.create({
      data: {
        applicationId: app.id,
        type: status === 'DONE' ? 'CHECKED' : 'CHECKED_WITHOUT_MODEL',
        actor: 'Automatic check',
      },
    });
  }
}
