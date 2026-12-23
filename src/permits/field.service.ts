import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { PermitApplication, PermitInspection, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { addBusinessDays, type Answers } from './building';
import type { AskDepartmentDto, InspectionResultDto, OpinionDto, RequestInspectionDto, ScheduleDto } from './dto/field.dto';
import { daysToChoose, isBusinessDay, outcomeOf, stageOf, stagesFor, type Item, type Slot } from './inspections';
import { PermitsService } from './permits.service';

const MAX_INSPECTIONS = 40;
const MAX_REVIEWS = 15;
const OPEN = ['REQUESTED', 'SCHEDULED'];
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
const asJson = (v: unknown) => v as Prisma.InputJsonValue;

/** Inspections on site after a building permit, and the opinions of other departments before a decision. */
@Injectable()
export class FieldService {
  constructor(private prisma: PrismaService, private permits: PermitsService) {}

  // ── Applicant (public, by reference) ──────────────────────────────────

  async request(reference: string, dto: RequestInspectionDto) {
    const app = await this.prisma.permitApplication.findUnique({ where: { reference: reference.trim().toUpperCase() } });
    if (!app) throw new NotFoundException('No application with this reference number');
    const stage = this.stage(app, dto.stage);
    if (!daysToChoose(stage.days).includes(dto.day)) throw new BadRequestException('Choose one of the days on the list');
    await this.create(app, dto.stage, { status: 'REQUESTED', askedFor: dto.day, dueOn: stage.days ? addBusinessDays(new Date(), stage.days) : null });
    await this.event(app.id, 'INSPECTION_REQUESTED', 'Applicant', `${stage.name}, ready on ${dto.day}`);
    return this.permits.track(app.reference);
  }

  // ── Staff ─────────────────────────────────────────────────────────────

  /** A clerk can also start one without a request, for example after a call. */
  async add(tenantId: string, id: string, userId: string, dto: ScheduleDto) {
    const app = await this.app(tenantId, id);
    if (!dto.stage) throw new BadRequestException('Choose the stage');
    this.stage(app, dto.stage);
    this.day(dto.day);
    const made = await this.create(app, dto.stage, { status: 'REQUESTED' });
    return this.schedule(tenantId, id, made.id, userId, dto);
  }

  async schedule(tenantId: string, id: string, inspectionId: string, userId: string, dto: ScheduleDto) {
    const app = await this.app(tenantId, id);
    const one = await this.inspection(id, inspectionId);
    this.day(dto.day);
    const changed = await this.prisma.permitInspection.updateMany({
      where: { id: one.id, status: { in: ['REQUESTED', 'SCHEDULED'] } },
      data: { status: 'SCHEDULED', day: dto.day, slot: dto.slot, inspector: dto.inspector },
    });
    if (!changed.count) throw new ConflictException('This inspection is already finished');
    const name = stageOf(app.kind, one.stage)!.name;
    await this.permits.write(app, 'INSPECTION_SCHEDULED', 'INSPECTION_SCHEDULED', await this.actor(userId),
      { inspection: { name, day: dto.day, slot: dto.slot as Slot, inspector: dto.inspector, items: (one.items as unknown as Item[]).map((i) => i.text) } },
      `${name}: ${dto.day}, ${dto.slot}, ${dto.inspector}`);
    return this.permits.get(tenantId, id);
  }

  async result(tenantId: string, id: string, inspectionId: string, userId: string, dto: InspectionResultDto) {
    const app = await this.app(tenantId, id);
    const one = await this.inspection(id, inspectionId);
    const before = one.items as unknown as Item[];
    if (dto.marks.length !== before.length) throw new BadRequestException('Mark every line of the checklist');
    const outcome = outcomeOf(dto.marks);
    if (!outcome) throw new BadRequestException('Mark at least one line as done or not done');
    const note = dto.note ?? '';
    if (outcome === 'FAILED' && note.length < 5) throw new BadRequestException('Say what has to be corrected');
    const items = before.map((i, n) => ({ text: i.text, mark: dto.marks[n] }));
    // One statement, so a result is written once.
    const changed = await this.prisma.permitInspection.updateMany({
      where: { id: one.id, status: 'SCHEDULED' },
      data: { status: outcome, items: asJson(items), note: note || null, doneAt: new Date() },
    });
    if (!changed.count) throw new ConflictException('Schedule the inspection first, or it is already finished');
    const name = stageOf(app.kind, one.stage)!.name;
    const failed = items.filter((i) => i.mark === 'no').map((i) => i.text);
    await this.permits.write(app, `INSPECTION_${outcome}`, `INSPECTION_${outcome}`, one.inspector ?? (await this.actor(userId)),
      { note: note || undefined, inspection: { name, day: one.day!, slot: one.slot as Slot, inspector: one.inspector ?? '', items: failed } }, note ? `${name}: ${note}` : name);
    return this.permits.get(tenantId, id);
  }

  async ask(tenantId: string, id: string, userId: string, dto: AskDepartmentDto) {
    const app = await this.app(tenantId, id);
    if (app.status === 'APPROVED' || app.status === 'DECLINED') throw new ConflictException('A decision has already been made');
    this.day(dto.dueOn);
    const rows = await this.prisma.permitReview.findMany({ where: { applicationId: id }, select: { department: true, answeredAt: true } });
    if (rows.length >= MAX_REVIEWS) throw new ConflictException('There are too many requests on this application');
    if (rows.some((r) => r.department === dto.department && !r.answeredAt)) throw new ConflictException('This department already has an open request');
    const actor = await this.actor(userId);
    await this.prisma.permitReview.create({ data: { applicationId: id, department: dto.department, question: dto.question, dueOn: dto.dueOn, askedBy: actor } });
    // The applicant sees who was asked. The question and the answer stay with the staff.
    await this.event(id, 'SENT_TO_DEPARTMENT', actor, dto.department);
    return this.permits.get(tenantId, id);
  }

  async answer(tenantId: string, id: string, reviewId: string, userId: string, dto: OpinionDto) {
    const app = await this.app(tenantId, id);
    if (dto.opinion !== 'NO_OBJECTION' && (dto.comment ?? '').length < 5) throw new BadRequestException('Write the conditions or the reason');
    const review = await this.prisma.permitReview.findFirst({ where: { id: reviewId, applicationId: app.id } });
    if (!review) throw new NotFoundException('Request not found');
    const actor = await this.actor(userId);
    const changed = await this.prisma.permitReview.updateMany({
      where: { id: reviewId, answeredAt: null },
      data: { opinion: dto.opinion, comment: dto.comment ?? null, answeredAt: new Date(), answeredBy: actor },
    });
    if (!changed.count) throw new ConflictException('This request already has an answer');
    await this.event(id, 'DEPARTMENT_ANSWERED', actor, review.department);
    return this.permits.get(tenantId, id);
  }

  // ── Shared ────────────────────────────────────────────────────────────

  private async app(tenantId: string, id: string) {
    const app = await this.prisma.permitApplication.findFirst({ where: { id, tenantId } });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }

  private stage(app: PermitApplication, id: string) {
    const stage = stagesFor(app.kind, (app.answers as Answers | null) ?? {}).find((s) => s.id === id);
    if (!stage) throw new BadRequestException('This permit has no such inspection');
    if (app.status !== 'APPROVED') throw new ConflictException('Inspections start after the permit is approved');
    return stage;
  }

  private day(day: string): void {
    if (!isBusinessDay(day) || day < today()) throw new BadRequestException('Choose a business day, today or later');
    if (day > addBusinessDays(new Date(), 60)) throw new BadRequestException('Choose a day within 60 business days');
  }

  private async inspection(applicationId: string, id: string): Promise<PermitInspection> {
    const one = await this.prisma.permitInspection.findFirst({ where: { id, applicationId } });
    if (!one) throw new NotFoundException('Inspection not found');
    return one;
  }

  private create(app: PermitApplication, stage: string, data: { status: 'REQUESTED'; askedFor?: string; dueOn?: string | null }) {
    const items: Item[] = stageOf(app.kind, stage)!.items.map((text) => ({ text, mark: null }));
    return this.prisma.$transaction(async (tx) => {
      // The lock keeps two clicks from opening the same stage twice.
      await tx.$queryRaw`SELECT id FROM "PermitApplication" WHERE id = ${app.id} FOR UPDATE`;
      const rows = await tx.permitInspection.findMany({ where: { applicationId: app.id }, select: { stage: true, status: true } });
      if (rows.length >= MAX_INSPECTIONS) throw new ConflictException('There are too many inspections on this permit');
      const same = rows.filter((r) => r.stage === stage);
      if (same.some((r) => OPEN.includes(r.status))) throw new ConflictException('This inspection is already requested');
      if (same.some((r) => r.status === 'PASSED')) throw new ConflictException('This stage has already passed');
      return tx.permitInspection.create({ data: { applicationId: app.id, stage, items: asJson(items), ...data } });
    });
  }

  private async actor(userId: string): Promise<string> {
    return (await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } }))?.name ?? 'City staff';
  }

  private async event(applicationId: string, type: string, actor: string, note: string): Promise<void> {
    await this.prisma.permitEvent.create({ data: { applicationId, type, actor, note } });
  }
}
