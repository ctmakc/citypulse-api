import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { PermitApplication, type PermitInspection, PermitStatus, Prisma } from '@prisma/client';
import { AiLimitError, AiService } from '../ai/ai.service';
import { publicCode } from '../common/codes';
import { KIND_NAME, addBusinessDays, type Answers, type PermitKind } from './building';
import { PrismaService } from '../prisma/prisma.service';
import { assertOpenTenant } from '../tenants/open-tenant';
import { ConfirmDto, CreatePermitDto, DecisionDto, RespondDto } from './dto/permit.dto';
import { decisionPdf } from './decision-pdf';
import { FILE_FIELDS, PermitFilesService, publicFile } from './files/permit-files.service';
import { decisionFileName, letter, type LetterKind } from './letters';
import {
  runCheck,
  type CheckInput,
  type CheckResult,
  type Values,
} from './permit-check';
import { daysToChoose, stagesFor } from './inspections';
import type { Lot } from './zones';
import { zoningApplies } from './permit-rules';
import { EXTRACTION_PROMPT, assignNumbers, byPosition, doubtSkipped, findNumbers, readingTask, skippedNumbers } from './read-numbers';

const FINAL: PermitStatus[] = ['APPROVED', 'DECLINED'];
const MAX_MODEL_CHECKS_PER_TENANT = 12;

/** The DTO instance carries every optional field as undefined; those must not erase earlier numbers. */
const stated = (m: object | undefined) =>
  Object.fromEntries(Object.entries(m ?? {}).filter(([, v]) => v !== undefined));

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

@Injectable()
export class PermitsService implements OnApplicationBootstrap {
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
        kind: dto.kind ?? 'minor_variance',
        answers: asJson(dto.answers ?? {}),
        reference: publicCode(dto.kind && dto.kind !== 'minor_variance' ? 'BP' : 'MV'),
        applicantName: dto.applicantName,
        address: dto.address,
        proposal: dto.proposal,
        documents: [...new Set(dto.documents)],
        septic: dto.septic ?? false,
        condo: dto.condo ?? false,
        measurements: asJson({ ...dto.measurements }),
        ...(dto.lot ? { lot: asJson({ ...dto.lot }) } : {}),
      },
    });
    await this.files.attach(app, dto.batch, dto.files);
    await this.write(app, 'RECEIVED', 'SUBMITTED', 'Applicant', { files: await this.sentNames(app.id, dto.batch) });
    this.startCheck(app);
    return { reference: app.reference, status: app.status };
  }

  /** Public view by reference. Leaves out the applicant's name and ids. */
  async track(reference: string) {
    const app = await this.prisma.permitApplication.findUnique({
      where: { reference: reference.trim().toUpperCase() },
      include: { events: { orderBy: { createdAt: 'asc' } }, files: { select: FILE_FIELDS, orderBy: { createdAt: 'asc' } }, inspections: { orderBy: { createdAt: 'asc' } } },
    });
    if (!app) throw new NotFoundException('No application with this reference number');
    return {
      reference: app.reference,
      kind: app.kind,
      dueOn: app.dueOn,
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
      ...this.site(app),
      events: app.events.map((e) => ({
        type: e.type,
        actor: e.actor,
        note: e.note,
        letter: e.letter,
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
    await this.files.attach(app, dto.batch, dto.files);
    const files = await this.sentNames(app.id, dto.batch);
    await this.write(app, 'RESPONDED', 'RESPONDED', 'Applicant', { files }, dto.message + (files.length ? `\nFiles: ${files.join(', ')}` : ''));
    this.startCheck(await this.prisma.permitApplication.findUniqueOrThrow({ where: { id: app.id } }));
    return this.track(app.reference);
  }

  /** The decision as a file. The reference number is the key, as on the status page. */
  async decisionFile(reference: string): Promise<{ name: string; data: Buffer }> {
    const app = await this.prisma.permitApplication.findUnique({ where: { reference: reference.trim().toUpperCase() }, include: { tenant: { select: { name: true } } } });
    if (!app || !FINAL.includes(app.status) || !app.decidedAt) throw new NotFoundException('There is no decision with this reference number');
    const data = await decisionPdf({
      city: app.tenant.name, reference: app.reference, kind: KIND_NAME[app.kind as PermitKind], address: app.address, proposal: app.proposal,
      approved: app.status === 'APPROVED', note: app.decisionNote ?? '', decidedBy: app.decidedBy ?? 'City staff',
      decidedAt: app.decidedAt, receivedAt: app.createdAt, check: app.check as unknown as CheckResult | null,
    });
    return { name: decisionFileName(app.reference), data };
  }

  /** The stages of an approved building permit with the days to choose from, and the visits so far. */
  private site(app: Pick<PermitApplication, 'kind' | 'status' | 'answers'> & { inspections: PermitInspection[] }) {
    if (app.status !== 'APPROVED') return { stages: [], inspections: [] };
    return {
      stages: stagesFor(app.kind, (app.answers as Answers | null) ?? {}).map((s) => ({
        id: s.id, name: s.name, items: s.items, clause: s.clause, sourceUrl: s.sourceUrl, days: s.days, daysClause: s.daysClause, sure: s.sure, choose: daysToChoose(s.days),
      })),
      inspections: app.inspections.map(({ applicationId: _applicationId, ...i }) => i),
    };
  }

  private async sentNames(applicationId: string, batch: string | undefined): Promise<string[]> {
    if (!batch) return [];
    return (await this.prisma.permitFile.findMany({ where: { applicationId, batch }, select: { name: true }, orderBy: { createdAt: 'asc' } })).map((f) => f.name);
  }

  /** One event in the history together with the letter it produces. Nothing is emailed. */
  async write(app: Pick<PermitApplication, 'id' | 'tenantId' | 'reference' | 'address' | 'createdAt' | 'kind'>, kind: LetterKind, type: string, actor: string, more: Parameters<typeof letter>[3], note?: string): Promise<void> {
    const city = (await this.prisma.tenant.findUniqueOrThrow({ where: { id: app.tenantId }, select: { name: true } })).name;
    await this.prisma.permitEvent.create({ data: { applicationId: app.id, type, actor, note, letter: asJson(letter(kind, app, city, more)) } });
  }

  // ── Staff ─────────────────────────────────────────────────────────────

  list(tenantId: string) {
    return this.prisma.permitApplication.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 200,
      // The queue says which permits wait for a visit or an answer.
      include: { inspections: { where: { status: { in: ['REQUESTED', 'SCHEDULED'] } }, select: { status: true, day: true } }, reviews: { where: { answeredAt: null }, select: { dueOn: true } } },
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
      include: { events: { orderBy: { createdAt: 'asc' } }, files: { select: FILE_FIELDS, orderBy: { createdAt: 'asc' } }, inspections: { orderBy: { createdAt: 'asc' } }, reviews: { orderBy: { createdAt: 'asc' } } },
    });
    if (!app) throw new NotFoundException('Application not found');
    return { ...app, ...this.site(app), files: app.files.map((f) => ({ ...publicFile(f), mime: f.mime })) };
  }

  async decide(tenantId: string, id: string, userId: string, dto: DecisionDto) {
    const app = await this.get(tenantId, id);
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
    await this.write(app, dto.decision, dto.decision, actor, { note: dto.note }, dto.note);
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
    const lot = dto.lot ? { ...dto.lot } : undefined;
    const input = { ...this.inputOf(app), ...(lot ? { lot } : {}), confirmed, files: await this.files.forCheck(id) };
    const check = runCheck(input, before?.read ?? {}, { model: before?.model ?? null, summary: before?.summary ?? null });
    await this.prisma.permitApplication.update({ where: { id }, data: { confirmed: asJson(confirmed), ...(lot ? { lot: asJson(lot) } : {}), check: asJson(check) } });
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const settled = [
      ...(lot ? [`zone: ${check.zone?.code ? `${check.zone.code}, ${check.zone.house?.toLowerCase()}` : 'not known'}`] : []),
      ...(dto.files?.length ? [`files looked at: ${dto.files.length}`] : []),
      ...check.rules.filter((r) => r.key in numbers).map((r) => `${r.rule.toLowerCase()}: ${r.proposed}`),
    ];
    if (settled.length) {
      await this.prisma.permitEvent.create({ data: { applicationId: id, type: 'CONFIRMED', actor: user?.name ?? 'City staff', note: settled.join('\n') } });
    }
    return this.get(tenantId, id);
  }

  /** A clerk accepts the application as complete. For a building permit the time for the decision runs from here. */
  async complete(tenantId: string, id: string, userId: string) {
    const app = await this.prisma.permitApplication.findFirst({ where: { id, tenantId } });
    if (!app) throw new NotFoundException('Application not found');
    const { review, totals } = (app.check ?? {}) as unknown as Partial<CheckResult>;
    if (!review || !totals) throw new BadRequestException('Only a checked building permit application has a time for the decision');
    if (app.checkStatus === 'PENDING') throw new ConflictException('The check is still running');
    if (totals.missing || totals.files) throw new ConflictException('Documents are missing or a file has not been looked at');
    const now = new Date();
    const dueOn = addBusinessDays(now, review.days);
    const changed = await this.prisma.permitApplication.updateMany({
      where: { id, tenantId, completeAt: null, status: { notIn: FINAL } },
      data: { completeAt: now, dueOn },
    });
    if (!changed.count) throw new ConflictException('The application is already complete or decided');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    await this.write(app, 'COMPLETE', 'COMPLETE', user?.name ?? 'City staff', { days: review.days, dueOn });
    return this.get(tenantId, id);
  }

  private inputOf(app: PermitApplication): CheckInput {
    return {
      kind: app.kind as PermitKind,
      ...(app.lot ? { lot: app.lot as unknown as Lot } : {}),
      answers: (app.answers as Answers | null) ?? {},
      documents: app.documents,
      septic: app.septic,
      condo: app.condo,
      measurements: app.measurements as Values,
      confirmed: (app.confirmed as Values | null) ?? {},
      proposal: app.proposal,
    };
  }

  // ── Check ─────────────────────────────────────────────────────────────

  /** A restart cuts off running checks. Without this they would say "running" for ever. */
  async onApplicationBootstrap(): Promise<void> {
    const cut = await this.prisma.permitApplication.findMany({ where: { checkStatus: 'PENDING' }, take: 200 });
    if (cut.length) this.logger.log(`Running ${cut.length} interrupted checks again`);
    void (async () => {
      await this.files.resume();
      for (const app of cut) await this.check(app).catch((err: Error) => this.logger.error(`Check of ${app.id} failed: ${err.message}`));
    })().catch((err: Error) => this.logger.error(`Interrupted checks: ${err.message}`));
  }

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
    // Decks, suites and demolition are not measured: there is nothing to ask a model.
    if (zoningApplies(input.kind ?? 'minor_variance')) try {
      const used = await this.prisma.permitEvent.count({
        where: { type: 'CHECKED', application: { tenantId: app.tenantId } },
      });
      if (used >= MAX_MODEL_CHECKS_PER_TENANT) throw new AiLimitError('Tenant limit reached');
      const numbers = findNumbers(app.proposal);
      const reply = await this.ai.completeJson(EXTRACTION_PROMPT, readingTask(app.proposal, numbers));
      let labels = byPosition(reply.json.numbers, numbers);
      let skipped = skippedNumbers(labels, numbers);
      if (skipped.length) {
        this.logger.warn(`${reply.provider} skipped ${skipped.length} of ${numbers.length} numbers for ${app.id}, asking again`);
        try {
          const again = await this.ai.completeJson(EXTRACTION_PROMPT, readingTask(app.proposal, numbers, skipped), reply.provider);
          // Only the missing numbers: the second answer cannot overrule the first.
          const wanted = new Set(skipped);
          labels = labels.concat(byPosition(again.json.numbers, numbers).filter((r) => wanted.has(Number((r as { n?: unknown } | null)?.n))));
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
