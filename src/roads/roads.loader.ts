import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { parse } from 'csv-parse';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { PrismaService } from '../prisma/prisma.service';
import { streetKey, type Point } from './corner';
import { ddl, finish } from './schema';
import { firstEntry } from './zip';

const CKAN =
  'https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/package_show?id=';
const YEARS = 3;
const BATCH = 2000;
/** The quietest year so far had about 8 000. Far fewer means a broken download or that the City renamed the types again. */
const LEAST_A_YEAR = 3000;
const STALE_HOURS = 20;
/** The City renamed the types in 2025 and put other road damage together with potholes, so both years count both. */
const TYPES = [
  'Road Pothole / Road Damage',
  'Pothole on Expressway',
  'Road - Pot hole',
  'Road - Damaged',
  'Pot hole on Expressway',
  'Road damaged on Expressway',
];

type Row = Record<string, string>;
interface Resource {
  name: string;
  format: string;
  url: string;
  last_modified: string | null;
}

const tidy = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** A pothole report. corner is null when the City gives only the start of a postal code. */
export function toReport(r: Row) {
  const type = tidy(r['Service Request Type']);
  const at = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)/.exec(r['Creation Date'] ?? '');
  if (!TYPES.includes(type) || !at) return null;
  const a = tidy(r['Intersection Street 1']);
  const b = tidy(r['Intersection Street 2']);
  return {
    at: `${at[1]}T${at[2]}`,
    type,
    status: tidy(r.Status) || 'Not stated',
    corner: a && b && a !== b ? ([a, b] as [string, string]) : null,
  };
}

/** Every pair of streets that meet at a point of the City's intersection file. */
export function toPairs(
  r: Row,
): { pairs: [string, string][]; point: Point } | null {
  const names = [
    ...new Set((r.INTERSECTION_DESC ?? '').split(' / ').map(tidy)),
  ].filter(Boolean);
  const m = /\[\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(r.geometry ?? '');
  if (names.length < 2 || !m) return null;
  return {
    pairs: names.flatMap((a, i) =>
      names.slice(i + 1).map((b): [string, string] => [a, b]),
    ),
    point: [Number(m[2]), Number(m[1])],
  };
}

export function toTraffic(r: Row) {
  const name = tidy(r.location_name);
  const street = name.split(':')[0].trim();
  const n = [r.avg_daily_vol, r.latitude, r.longitude].map((x) =>
    x ? Number(x) : NaN,
  );
  if (!name.includes(':') || n.some((x) => !Number.isFinite(x))) return null;
  if (!/^\d{4}-\d\d-\d\d/.test(r.latest_count_date_start ?? '')) return null;
  return {
    key: streetKey(street),
    street,
    name,
    per_day: Math.round(n[0]),
    counted: r.latest_count_date_start.slice(0, 10),
    lat: n[1],
    lon: n[2],
  };
}

@Injectable()
export class RoadsLoader implements OnApplicationBootstrap {
  private readonly logger = new Logger(RoadsLoader.name);
  private busy = false;

  constructor(private prisma: PrismaService) {}

  /** Only the live server keeps the files fresh by itself; elsewhere run scripts/load-roads.ts. */
  onApplicationBootstrap() {
    if (process.env.NODE_ENV === 'production')
      setTimeout(() => void this.refresh(), 60_000).unref();
  }

  /** The reports change once a month, the other files daily. Hourly check, so a failed download is tried again soon. */
  @Cron('0 45 * * * *')
  async hourly() {
    if (process.env.NODE_ENV === 'production') await this.refresh();
  }

  async refresh() {
    if (this.busy) return;
    this.busy = true;
    try {
      if (await this.fresh()) return;
      this.logger.log(`Pothole reports loaded: ${await this.load()}`);
    } catch (err) {
      this.logger.error(
        `Pothole reports were not loaded, the previous copy stays: ${(err as Error).message}`,
      );
    } finally {
      this.busy = false;
    }
  }

  private async fresh(): Promise<boolean> {
    const [t] = await this.prisma.$queryRawUnsafe<{ there: boolean }[]>(
      `SELECT to_regclass('rd.meta') IS NOT NULL AS there`,
    );
    if (!t.there) return false;
    const rows = await this.prisma.$queryRawUnsafe<unknown[]>(
      `SELECT 1 FROM rd.meta WHERE loaded_at > now() - interval '${STALE_HOURS} hours'`,
    );
    return rows.length > 0;
  }

  async load(): Promise<number> {
    const run = (sql: string, ...args: unknown[]) =>
      this.prisma.$executeRawUnsafe(sql, ...args);
    for (const sql of ddl('rd_new')) await run(sql);
    const insert = async (table: string, cols: string, rows: object[]) => {
      for (let i = 0; i < rows.length; i += BATCH)
        await run(
          `INSERT INTO rd_new.${table} SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(${cols})`,
          JSON.stringify(rows.slice(i, i + BATCH)),
        );
    };

    const corners = new Map<
      string,
      { id: number; a: string; b: string; points: Point[] }
    >();
    const corner = (a: string, b: string) => {
      const [x, y] = [a, b].sort();
      const key = `${x}|${y}`;
      let c = corners.get(key);
      if (!c)
        corners.set(
          key,
          (c = { id: corners.size + 1, a: x, b: y, points: [] }),
        );
      return c;
    };

    const crossings = await this.resource(
      'intersection-file-city-of-toronto',
      (r) => r.format === 'CSV' && r.name.includes('4326'),
    );
    for await (const row of rowsOf(await body(crossings.url))) {
      const x = toPairs(row);
      for (const [a, b] of x?.pairs ?? []) corner(a, b).points.push(x!.point);
    }

    const files = (
      await this.resources('311-service-requests-customer-initiated')
    )
      .filter((r) => /^311 service requests \d{4}$/i.test(r.name))
      .sort((a, b) => b.name.slice(-4).localeCompare(a.name.slice(-4)))
      .slice(0, YEARS);
    if (files.length < YEARS) throw new Error('the yearly files were renamed');
    const reports: object[] = [];
    const times: string[] = [];
    let unplaced = 0;
    for (const f of files) {
      const before = times.length;
      const zip = Buffer.from(await (await get(f.url)).arrayBuffer());
      for await (const row of rowsOf(firstEntry(zip))) {
        const r = toReport(row);
        if (!r) continue;
        times.push(r.at);
        if (!r.corner) unplaced += 1;
        else
          reports.push({
            corner_id: corner(...r.corner).id,
            at: r.at,
            type: r.type,
            status: r.status,
          });
      }
      // The first weeks of January hold few reports, and that is no reason to refuse the file.
      const whole = f !== files[0];
      if (whole && times.length - before < LEAST_A_YEAR)
        throw new Error(`${f.name}: only ${times.length - before} reports`);
    }

    const counts = await this.resource(
      'traffic-volumes-midblock-vehicle-speed-volume-and-classification-counts',
      (r) =>
        r.format === 'CSV' && r.name === 'svc_most_recent_summary_data.csv',
    );
    const traffic: object[] = [];
    for await (const row of rowsOf(await body(counts.url))) {
      const t = toTraffic(row);
      if (t) traffic.push(t);
    }
    if (!traffic.length) throw new Error('no traffic counts in the download');

    await insert(
      'corner',
      'id int, a text, b text, a_key text, b_key text, points jsonb',
      [...corners.values()].map((c) => ({
        ...c,
        a_key: streetKey(c.a),
        b_key: streetKey(c.b),
      })),
    );
    await insert(
      'report',
      'corner_id int, at text, type text, status text',
      reports,
    );
    await insert(
      'traffic',
      'key text, street text, name text, per_day int, counted date, lat float8, lon float8',
      traffic,
    );
    for (const sql of finish('rd_new')) await run(sql);
    times.sort();
    await run(
      `INSERT INTO rd_new.meta VALUES (now(), $1::date, $2, $3, $4::int, $5::int, $6::int, $7::int)`,
      (files[0].last_modified ?? new Date().toISOString()).slice(0, 10),
      times[0],
      times[times.length - 1],
      reports.length,
      unplaced,
      corners.size,
      traffic.length,
    );
    await this.prisma.$transaction([
      this.prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS rd CASCADE`),
      this.prisma.$executeRawUnsafe(`ALTER SCHEMA rd_new RENAME TO rd`),
    ]);
    return reports.length;
  }

  private async resources(dataset: string): Promise<Resource[]> {
    const json = (await (await get(CKAN + dataset)).json()) as {
      result: { resources: Resource[] };
    };
    return json.result.resources;
  }
  private async resource(dataset: string, is: (r: Resource) => boolean) {
    const found = (await this.resources(dataset)).find(is);
    if (!found) throw new Error(`${dataset}: the file was renamed`);
    return found;
  }
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!res.ok || !res.body) throw new Error(`${url} answered ${res.status}`);
  return res;
}
const body = async (url: string) =>
  Readable.fromWeb((await get(url)).body as ReadableStream);
const rowsOf = (from: Readable) =>
  from.pipe(
    parse({ columns: true, bom: true, relax_column_count: true }),
  ) as AsyncIterable<Row>;
