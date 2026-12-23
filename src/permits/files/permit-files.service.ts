import { createHash } from 'node:crypto';
import { BadRequestException, ConflictException, HttpException, Injectable, Logger, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma, type PermitFile } from '@prisma/client';
import { AiService } from '../../ai/ai.service';
import { PrismaService } from '../../prisma/prisma.service';
import { assertOpenTenant } from '../../tenants/open-tenant';
import type { CheckedFile } from '../permit-check';
import type { PermitKind } from '../building';
import type { Candidate } from '../read-numbers';
import { documentName as nameOf, titlesOf, zoningApplies } from '../permit-rules';
import { cleanName, kindOf } from './file-kind';
import { readPdf } from './pdf';
import {
  PICTURE_PROMPT, filePrompt, fileTask, labelsOf, numbersIn, sheetsIn, titleIn, valuesByWords, valuesFrom,
  type FileReading, type Labels, type Titled,
} from './read-file';

const MB = 1024 * 1024;
const MAX_PER_BATCH = 15;
const MAX_TENANT_BYTES = 40 * MB;
const MAX_ALL_BYTES = 1500 * MB;
const MAX_MODEL_READINGS_PER_TENANT = 25;
/** A picture has to fit into one request to the model. */
const MAX_PICTURE_BYTES = 2.9 * MB;
const MAX_REMEMBERED = 300;

/** Everything but the bytes. */
export const FILE_FIELDS = {
  id: true, name: true, mime: true, size: true, docId: true, docFrom: true, version: true,
  replacedAt: true, status: true, reading: true, createdAt: true,
} satisfies Prisma.PermitFileSelect;
export type FileRow = Prisma.PermitFileGetPayload<{ select: typeof FILE_FIELDS }>;

/** Why a person has to look at this file; null when nothing is in doubt. */
export function doubtOf(f: Pick<FileRow, 'docId' | 'docFrom' | 'status' | 'reading'>): string | null {
  if (f.docFrom === 'staff') return null;
  const r = f.reading as unknown as FileReading | null;
  if (f.status !== 'READ' || !r) return r?.note ?? 'The file was not read.';
  if (!f.docId) return 'The file matches no document on the list.';
  if (r.also?.includes(f.docId)) return null;
  if (r.docId && r.docId !== f.docId) return `Sent as ${nameOf(f.docId)}, but it looks like ${nameOf(r.docId)}.`;
  if (!r.docId) return `The name “${nameOf(f.docId)}” was not found in the file.`;
  if (r.docFrom === 'model') return 'The document type was recognised by the language model, not by its title.';
  return null;
}

/** What the applicant may see about a file. */
export const publicFile = (f: FileRow) => ({
  id: f.id, name: f.name, size: f.size, docId: f.docId, version: f.version, replaced: !!f.replacedAt,
  also: (f.reading as unknown as FileReading | null)?.also ?? [], status: f.status, doubt: f.status === 'READING' ? null : doubtOf(f), createdAt: f.createdAt,
  numbers: Object.entries((f.reading as unknown as FileReading | null)?.values ?? {}).map(([key, v]) => ({ key, value: v.value, sure: !v.unsure && !v.approximate })),
});

@Injectable()
export class PermitFilesService {
  private readonly logger = new Logger(PermitFilesService.name);
  private readonly running = new Map<string, Promise<void>>();
  /** Labels of sheets already read, by a hash of the question. The same example sheets come with every demo city. */
  private readonly remembered = new Map<string, { labels: Labels; model: string; provider: string }>();

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
  ) {}

  /** Takes one file and starts reading it. It belongs to nobody until an application is sent with it. */
  async upload(dto: { tenantId: string; batch: string; kind?: PermitKind }, file: { originalname: string; buffer: Buffer } | undefined) {
    if (!file?.buffer.length) throw new BadRequestException('Choose a file to upload.');
    await assertOpenTenant(this.prisma, dto.tenantId);
    const mime = kindOf(file.buffer);
    if (!mime) throw new BadRequestException('Only PDF, PNG, JPEG and WebP files are accepted.');
    const [inBatch, own, all] = await Promise.all([
      this.prisma.permitFile.count({ where: { tenantId: dto.tenantId, batch: dto.batch } }),
      this.prisma.permitFile.aggregate({ where: { tenantId: dto.tenantId }, _sum: { size: true } }),
      this.prisma.permitFile.aggregate({ _sum: { size: true } }),
    ]);
    if (inBatch >= MAX_PER_BATCH) throw new ConflictException(`An application takes up to ${MAX_PER_BATCH} files at a time.`);
    if ((own._sum.size ?? 0) + file.buffer.length > MAX_TENANT_BYTES) throw new PayloadTooLargeException('This demo city has used its space for files.');
    if ((all._sum.size ?? 0) + file.buffer.length > MAX_ALL_BYTES) throw new HttpException('File storage is full. Please try again in an hour.', 507);
    const row = await this.prisma.permitFile.create({
      data: { tenantId: dto.tenantId, batch: dto.batch, kind: dto.kind ?? 'minor_variance', name: cleanName(file.originalname), mime, size: file.buffer.length, data: new Uint8Array(file.buffer) },
      select: FILE_FIELDS,
    });
    this.start(row.id);
    return publicFile(row);
  }

  async staged(batch: string) {
    const rows = await this.prisma.permitFile.findMany({ where: { batch, applicationId: null }, select: FILE_FIELDS, orderBy: { createdAt: 'asc' } });
    return rows.map(publicFile);
  }

  async removeStaged(batch: string, id: string): Promise<void> {
    const gone = await this.prisma.permitFile.deleteMany({ where: { id, batch, applicationId: null } });
    if (!gone.count) throw new NotFoundException('No such file');
  }

  /** Files of one upload form join the application. */
  async attach(app: { id: string; tenantId: string }, batch: string | undefined, chosen: { id: string; docId?: string | null }[] = []): Promise<number> {
    if (!batch || !chosen.length) return 0;
    const mine = { tenantId: app.tenantId, batch, applicationId: null };
    let joined = 0;
    for (const { id, docId } of chosen) {
      if (docId) await this.prisma.permitFile.updateMany({ where: { ...mine, id, OR: [{ docId: null }, { docId: { not: docId } }] }, data: { docId, docFrom: 'applicant' } });
      joined += (await this.prisma.permitFile.updateMany({ where: { ...mine, id }, data: { applicationId: app.id } })).count;
    }
    await this.numberVersions(app.id);
    return joined;
  }

  /** Files for one document sent at different times are versions of it; only the latest one counts. */
  private async numberVersions(applicationId: string): Promise<void> {
    const rows = await this.prisma.permitFile.findMany({
      where: { applicationId },
      select: { id: true, docId: true, batch: true, version: true, replacedAt: true },
      orderBy: { createdAt: 'asc' },
    });
    for (const row of rows) {
      const rounds = [...new Set(rows.filter((r) => row.docId && r.docId === row.docId).map((r) => r.batch))];
      const version = Math.max(1, rounds.indexOf(row.batch) + 1);
      const replaced = version < rounds.length;
      if (version === row.version && replaced === !!row.replacedAt) continue;
      await this.prisma.permitFile.update({ where: { id: row.id }, data: { version, replacedAt: replaced ? (row.replacedAt ?? new Date()) : null }, select: { id: true } });
    }
  }

  /** Waits until every current file has been read, then hands over what the check needs. */
  async forCheck(applicationId: string): Promise<CheckedFile[]> {
    const where = { applicationId, replacedAt: null };
    const waiting = await this.prisma.permitFile.findMany({ where: { ...where, status: 'READING' }, select: { id: true } });
    await Promise.all(waiting.map(({ id }) => this.start(id)));
    await this.numberVersions(applicationId);
    const rows = await this.prisma.permitFile.findMany({ where, select: FILE_FIELDS, orderBy: { createdAt: 'asc' } });
    return rows.map((f) => ({
      id: f.id, name: f.name, version: f.version, docId: f.docId, doubt: doubtOf(f),
      also: (f.reading as unknown as FileReading | null)?.also,
      values: (f.reading as unknown as FileReading | null)?.values ?? {},
    }));
  }

  /** The bytes, for staff of the same city only. */
  async open(tenantId: string, applicationId: string, id: string): Promise<Pick<PermitFile, 'name' | 'mime' | 'data'>> {
    const file = await this.prisma.permitFile.findFirst({ where: { id, applicationId, tenantId }, select: { name: true, mime: true, data: true } });
    if (!file) throw new NotFoundException('File not found');
    return file;
  }

  /** A clerk looked at the file and says what it is. */
  async sort(tenantId: string, applicationId: string, id: string, docId: string | null): Promise<void> {
    const changed = await this.prisma.permitFile.updateMany({ where: { id, applicationId, tenantId }, data: { docId, docFrom: 'staff' } });
    if (!changed.count) throw new NotFoundException('File not found');
    await this.numberVersions(applicationId);
  }

  /** Files that were not read get another try with the next check. */
  async retry(applicationId: string): Promise<void> {
    await this.prisma.permitFile.updateMany({ where: { applicationId, replacedAt: null, status: 'UNREAD' }, data: { status: 'READING' } });
  }

  /** Uploads that never became part of an application. Those of a demo city go with the city. */
  @Cron('0 23 * * * *')
  async dropAbandoned(): Promise<void> {
    await this.prisma.permitFile.deleteMany({ where: { applicationId: null, createdAt: { lt: new Date(Date.now() - 24 * 3_600_000) } } });
  }

  private start(id: string): Promise<void> {
    const now = this.running.get(id);
    if (now) return now;
    const work = this.read(id)
      .catch((err: Error) => this.logger.error(`Reading of file ${id} failed: ${err.message}`))
      .finally(() => this.running.delete(id));
    this.running.set(id, work);
    return work;
  }

  /** Files whose reading a restart cut off, for forms that are still open. The rest is read with the check. */
  async resume(): Promise<void> {
    const cut = await this.prisma.permitFile.findMany({ where: { status: 'READING', applicationId: null }, select: { id: true }, take: 200 });
    for (const { id } of cut) await this.read(id);
  }

  private async label(prompt: string, task: string, numbers: Candidate[], docs: Titled[]) {
    const key = createHash('sha256').update(`${prompt}\n${task}`).digest('hex');
    const known = this.remembered.get(key);
    if (known) return { json: { ...known.labels } as Record<string, unknown>, model: known.model, provider: known.provider };
    const reply = await this.ai.completeJson(prompt, task);
    const labels = labelsOf(reply.json, numbers, docs);
    if (labels) {
      if (this.remembered.size >= MAX_REMEMBERED) this.remembered.delete(this.remembered.keys().next().value as string);
      this.remembered.set(key, { labels, model: reply.model, provider: reply.provider });
    }
    return reply;
  }

  async read(id: string): Promise<void> {
    const file = await this.prisma.permitFile.findUnique({ where: { id }, select: { tenantId: true, kind: true, name: true, mime: true, data: true } });
    if (!file) return;
    const reading: FileReading = { docId: null, docFrom: null, values: {}, source: null, pages: null, model: null, note: null };
    const docs = titlesOf(file.kind as PermitKind);
    let text = '';
    try {
      const allowed = (await this.prisma.permitFile.count({ where: { tenantId: file.tenantId, status: { not: 'READING' } } })) < MAX_MODEL_READINGS_PER_TENANT;
      let picture: { mime: string; data: Uint8Array } | null = null;
      if (file.mime === 'application/pdf') {
        const pdf = await readPdf(file.data);
        reading.pages = pdf.pages;
        text = pdf.text;
        reading.source = 'text';
        if (pdf.picture) picture = { mime: 'image/png', data: pdf.picture };
      } else picture = { mime: file.mime, data: file.data };
      if (picture) {
        reading.source = 'picture';
        if (picture.data.length > MAX_PICTURE_BYTES) throw new Error('The picture is too large to read.');
        if (!allowed) throw new Error('This demo city has used its limit of files read by the language model.');
        const seen = await this.ai.readPicture(PICTURE_PROMPT, picture.mime, picture.data);
        text = /^none\.?$/i.test(seen.text) ? '' : seen.text;
        reading.model = `${seen.model} (${seen.provider})`;
      }
      if (!/[a-z]{3}/i.test(text)) throw new Error('No readable text was found in the file.');
      const { flat, numbers: found } = numbersIn(text);
      const numbers = zoningApplies(file.kind as PermitKind) ? found : [];
      reading.docId = titleIn(text, docs);
      const sheets = sheetsIn(text, docs);
      reading.docId ??= sheets[0] ?? null;
      reading.also = sheets.filter((id) => id !== reading.docId);
      if (reading.docId) reading.docFrom = 'title';
      // Nothing left to ask when the title is there and the page has no numbers for the by-law.
      if (!reading.docId || numbers.length) {
        try {
          if (!allowed) throw new Error('reading limit of the city');
          const reply = await this.label(filePrompt(docs), fileTask(file.name, flat, numbers), numbers, docs);
          reading.model ??= `${reply.model} (${reply.provider})`;
          reading.values = valuesFrom(reply.json.numbers, numbers, reading.source === 'picture');
          const said = reply.json.document;
          if (!reading.docId && typeof said === 'string' && docs.some((d) => d.id === said)) Object.assign(reading, { docId: said, docFrom: 'model' });
        } catch (err) {
          this.logger.warn(`Model step skipped for file ${id}: ${(err as Error).message}`);
          reading.values = valuesByWords(numbers);
        }
      }
    } catch (err) {
      const message = (err as Error).message;
      this.logger.warn(`File ${id} not read: ${message}`);
      reading.note = /^(The picture is too|This demo city|No readable text)/.test(message) ? message : 'The file could not be read automatically.';
    }
    const done = { status: reading.note ? ('UNREAD' as const) : ('READ' as const), reading: reading as unknown as Prisma.InputJsonValue };
    // The applicant or a clerk may already have said what the file is. The status goes last: whoever sees "read" sees the document too.
    if (reading.docId) await this.prisma.permitFile.updateMany({ where: { id, docFrom: null }, data: { docId: reading.docId, docFrom: reading.docFrom } });
    await this.prisma.permitFile.updateMany({ where: { id }, data: done });
  }
}
