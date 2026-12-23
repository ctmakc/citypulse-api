import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { parse } from 'csv-parse';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { PrismaService } from '../prisma/prisma.service';
import { cleanStreet, parseHouse } from './address';
import { ddl, finish } from './schema';

const DATASET =
  'https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/5da2e2e8-659e-4850-ae43-47b7f7ad6b62/resource';
const FILES = {
  record: `${DATASET}/05994276-0021-47e1-afa0-ca874733b98f/download/investigations.csv`,
  address: `${DATASET}/e951bde8-19ae-48aa-af5f-efb2cc52813a/download/addresses.csv`,
  defect: `${DATASET}/199c8123-ff7b-40bc-a415-7177e50359ea/download/deficiencies.csv`,
};
const BATCH = 2000;
/** The file has had about 150 000 entries. A much shorter one is a broken download, not a quiet city. */
const LEAST_RECORDS = 60_000;
const STALE_HOURS = 20;

type Row = Record<string, string>;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** "Jul 31, 2026" -> 2026-07-31 */
export function fileDate(s: string | undefined): string | null {
  const m = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/.exec((s ?? '').trim());
  const month = m ? MONTHS.indexOf(m[1]) + 1 : 0;
  return m && month
    ? `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`
    : null;
}

export function toRecord(r: Row) {
  const number = (r['INVESTIGATION#'] ?? '').trim();
  if (!/^\d+$/.test(r.INVESTIGATION_ID ?? '') || !number) return null;
  const status = (r.CURRENT_STATUS ?? '').trim() || 'Not stated';
  return {
    id: r.INVESTIGATION_ID,
    number,
    kind: /IV$/.test(number) ? 'order' : 'request',
    type: (r.INVESTIGATION_TYPE ?? '').trim() || 'Not stated',
    opened: fileDate(r.IN_DATE),
    status,
    closed: /^closed/i.test(status),
  };
}

export function toAddress(r: Row) {
  const house = parseHouse(r.PROPHOUSE ?? '');
  const street = cleanStreet(r.PROPSTREET ?? '');
  if (!house || !street || !/^\d+$/.test(r.INVESTIGATION_ID ?? '')) return null;
  return {
    record_id: r.INVESTIGATION_ID,
    label: (r.ASSESSED_OR_MAILING_ADDRESS ?? '').replace(/\s+/g, ' ').trim(),
    house_from: house.houseFrom,
    house_to: house.houseTo,
    suffix: house.suffix,
    street,
    type: (r.PROPSTREETTYPE ?? '').trim().toUpperCase(),
    dir: (r.PROPSTREETDIRECTION ?? '').trim().toUpperCase(),
  };
}

export function toDefect(r: Row) {
  if (!/^\d+$/.test(r.INVESTIGATION_ID ?? '')) return null;
  return {
    record_id: r.INVESTIGATION_ID,
    text: (r.TEXT ?? '').replace(/\s+/g, ' ').trim() || null,
    open: (r.STATUS ?? '').trim() === 'Open',
  };
}

@Injectable()
export class BylawLoader implements OnApplicationBootstrap {
  private readonly logger = new Logger(BylawLoader.name);
  private busy = false;

  constructor(private prisma: PrismaService) {}

  /** Only the live server keeps the file fresh by itself; elsewhere run scripts/load-bylaw.ts. */
  onApplicationBootstrap() {
    if (process.env.NODE_ENV === 'production')
      setTimeout(() => void this.refresh(), 20_000).unref();
  }

  /** The city replaces the file every day. Hourly check, so that a failed download is tried again soon. */
  @Cron('0 20 * * * *')
  async hourly() {
    if (process.env.NODE_ENV === 'production') await this.refresh();
  }

  async refresh() {
    if (this.busy) return;
    this.busy = true;
    try {
      if (await this.fresh()) return;
      const n = await this.load();
      this.logger.log(`By-law investigation file loaded: ${n} entries`);
    } catch (err) {
      this.logger.error(
        `By-law investigation file was not loaded, the previous copy stays: ${(err as Error).message}`,
      );
    } finally {
      this.busy = false;
    }
  }

  private async fresh(): Promise<boolean> {
    const [t] = await this.prisma.$queryRawUnsafe<{ there: boolean }[]>(
      `SELECT to_regclass('bl.meta') IS NOT NULL AS there`,
    );
    if (!t.there) return false;
    const rows = await this.prisma.$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM bl.meta WHERE loaded_at > now() - interval '${STALE_HOURS} hours'`,
    );
    return rows.length > 0;
  }

  async load(): Promise<number> {
    const run = (sql: string, ...args: unknown[]) =>
      this.prisma.$executeRawUnsafe(sql, ...args);
    for (const sql of ddl('bl_new')) await run(sql);
    const at = await this.copy(FILES.record, toRecord, (json) =>
      run(
        `INSERT INTO bl_new.record SELECT * FROM jsonb_to_recordset($1::jsonb)
           AS x(id bigint, number text, kind text, type text, opened date, status text, closed boolean) ON CONFLICT DO NOTHING`,
        json,
      ),
    );
    await this.copy(FILES.address, toAddress, (json) =>
      run(
        `INSERT INTO bl_new.address SELECT * FROM jsonb_to_recordset($1::jsonb)
           AS x(record_id bigint, label text, house_from int, house_to int, suffix text, street text, type text, dir text)`,
        json,
      ),
    );
    await this.copy(FILES.defect, toDefect, (json) =>
      run(
        `INSERT INTO bl_new.defect SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(record_id bigint, text text, open boolean)`,
        json,
      ),
    );
    for (const sql of finish('bl_new')) await run(sql);
    await run(
      `INSERT INTO bl_new.meta SELECT now(), $1::date, min(opened), max(opened), count(*)::int,
         (SELECT count(DISTINCT label)::int FROM bl_new.address) FROM bl_new.record`,
      at,
    );
    const [{ records }] = await this.prisma.$queryRawUnsafe<
      { records: number }[]
    >(`SELECT records FROM bl_new.meta`);
    if (records < LEAST_RECORDS)
      throw new Error(`only ${records} entries in the download`);
    await this.prisma.$transaction([
      this.prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS bl CASCADE`),
      this.prisma.$executeRawUnsafe(`ALTER SCHEMA bl_new RENAME TO bl`),
    ]);
    return records;
  }

  /** Streams one CSV into the database in batches and returns the date the city last changed the file. */
  private async copy(
    url: string,
    map: (r: Row) => object | null,
    insert: (json: string) => Promise<unknown>,
  ): Promise<string> {
    const res = await fetch(url, { signal: AbortSignal.timeout(300_000) });
    if (!res.ok || !res.body) throw new Error(`${url} answered ${res.status}`);
    const rows = Readable.fromWeb(res.body as ReadableStream).pipe(
      parse({ columns: true, bom: true, relax_column_count: true }),
    );
    let batch: object[] = [];
    for await (const row of rows as AsyncIterable<Row>) {
      const item = map(row);
      if (item) batch.push(item);
      if (batch.length === BATCH) {
        await insert(JSON.stringify(batch));
        batch = [];
      }
    }
    if (batch.length) await insert(JSON.stringify(batch));
    const changed = new Date(res.headers.get('last-modified') ?? Date.now());
    return changed.toISOString().slice(0, 10);
  }
}
