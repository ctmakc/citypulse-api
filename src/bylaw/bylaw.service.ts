import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { parseAddress, type Asked } from './address';

const RECENT = 12;
const DEFECTS = 8;
const CHOICES = 8;

export interface Source {
  title: string;
  url: string;
  licence: string;
  licenceUrl: string;
  attribution: string;
  fileDate: string;
  loadedAt: string;
  firstOpened: string;
  lastOpened: string;
  records: number;
  addresses: number;
}

export interface Tally {
  type: string;
  total: number;
  open: number;
}
export interface Entry {
  number: string;
  kind: 'request' | 'order';
  type: string;
  opened: string | null;
  status: string;
  closed: boolean;
}
export interface Choice {
  address: string;
  entries: number;
}

export interface History {
  /** found: entries at this address. choose: several addresses fit. none: the street is in the file, the number is not. */
  status: 'found' | 'choose' | 'none' | 'unknown_street' | 'not_an_address';
  address: string | null;
  source: Source;
  requests: {
    total: number;
    open: number;
    first: string | null;
    last: string | null;
    byType: Tally[];
  } | null;
  orders: { total: number; open: number; byType: Tally[] } | null;
  entries: Entry[];
  /** Every dated entry, oldest first, for the time line. */
  marks: { opened: string; kind: Entry['kind']; closed: boolean }[];
  defects: {
    total: number;
    open: number;
    common: { text: string; total: number; open: number }[];
  } | null;
  /** Other addresses in the file that may cover the same building, such as 25-45 for number 31. */
  choices: Choice[];
}

@Injectable()
export class BylawService {
  constructor(private prisma: PrismaService) {}

  private async read<T>(sql: string, ...args: unknown[]): Promise<T[]> {
    try {
      return await this.prisma.$queryRawUnsafe<T[]>(sql, ...args);
    } catch (err) {
      if (/relation "bl\.|schema "bl"/.test((err as Error).message)) {
        throw new ServiceUnavailableException(
          'The city file is not loaded yet',
        );
      }
      throw err;
    }
  }

  async source(): Promise<Source> {
    const [m] = await this.read<
      Omit<Source, 'title' | 'url' | 'licence' | 'licenceUrl' | 'attribution'>
    >(
      `SELECT file_date::text AS "fileDate", loaded_at::text AS "loadedAt", first_opened::text AS "firstOpened",
              last_opened::text AS "lastOpened", records, addresses FROM bl.meta`,
    );
    return {
      title: 'Municipal Licensing and Standards Investigation Activity',
      url: 'https://open.toronto.ca/dataset/municipal-licensing-and-standards-investigation-activity/',
      licence: 'Open Government Licence – Toronto',
      licenceUrl: 'https://open.toronto.ca/open-data-license/',
      attribution:
        'Contains information licensed under the Open Government Licence – Toronto.',
      ...m,
    };
  }

  async history(q: string): Promise<History> {
    const source = await this.source();
    const empty = {
      address: null,
      source,
      requests: null,
      orders: null,
      entries: [],
      marks: [],
      defects: null,
      choices: [],
    };
    const asked = parseAddress(q);
    if (!asked) return { status: 'not_an_address', ...empty };

    const found = await this.candidates(asked);
    const exact = found.filter((c) => c.exact);
    const near = found
      .filter((c) => !c.exact)
      .map(({ address, entries }) => ({ address, entries }));
    if (exact.length === 1)
      return {
        status: 'found',
        ...empty,
        ...(await this.at(exact[0].address)),
        choices: near,
      };
    if (exact.length + near.length > 0) {
      return {
        status: 'choose',
        ...empty,
        choices: [...exact, ...near].map(({ address, entries }) => ({
          address,
          entries,
        })),
      };
    }
    const [street] = await this.read<{ n: number }>(
      `SELECT count(*)::int AS n FROM bl.address WHERE street = $1`,
      asked.street,
    );
    return { status: street.n > 0 ? 'none' : 'unknown_street', ...empty };
  }

  private candidates(a: Asked) {
    return this.read<Choice & { exact: boolean }>(
      `SELECT a.label AS address, count(DISTINCT a.record_id)::int AS entries,
              bool_or(a.suffix = $2 AND a.house_from = $1 AND a.house_to = coalesce($3::int, $1)) AS exact
         FROM bl.address a JOIN bl.record r ON r.id = a.record_id
        WHERE a.street = $4 AND a.house_from <= $1 AND a.house_to >= $1
          AND ($5::text IS NULL OR a.type = $5) AND ($6::text IS NULL OR a.dir = $6)
        GROUP BY a.label ORDER BY exact DESC, entries DESC, a.label LIMIT ${CHOICES}`,
      a.house,
      a.suffix,
      a.houseTo,
      a.street,
      a.type,
      a.dir,
    );
  }

  private async at(address: string) {
    const ids = `SELECT DISTINCT record_id FROM bl.address WHERE label = $1`;
    const [entries, defects, common] = await Promise.all([
      this.read<Entry>(
        `SELECT number, kind, type, opened::text, status, closed FROM bl.record WHERE id IN (${ids})
          ORDER BY closed, opened DESC NULLS LAST, id DESC`,
        address,
      ),
      this.read<{ total: number; open: number }>(
        `SELECT count(*)::int AS total, (count(*) FILTER (WHERE open))::int AS open FROM bl.defect WHERE record_id IN (${ids})`,
        address,
      ),
      this.read<{ text: string; total: number; open: number }>(
        `SELECT text, count(*)::int AS total, (count(*) FILTER (WHERE open))::int AS open FROM bl.defect
          WHERE record_id IN (${ids}) AND text IS NOT NULL GROUP BY text ORDER BY open DESC, total DESC, text LIMIT ${DEFECTS}`,
        address,
      ),
    ]);
    const requests = entries.filter((e) => e.kind === 'request');
    const orders = entries.filter((e) => e.kind === 'order');
    const dates = requests
      .map((e) => e.opened)
      .filter((d): d is string => !!d)
      .sort();
    return {
      address,
      requests: {
        ...sum(requests),
        first: dates[0] ?? null,
        last: dates.at(-1) ?? null,
        byType: tally(requests),
      },
      orders: { ...sum(orders), byType: tally(orders) },
      entries: entries.slice(0, RECENT),
      marks: entries
        .flatMap((e) =>
          e.opened
            ? [{ opened: e.opened, kind: e.kind, closed: e.closed }]
            : [],
        )
        .sort((a, b) => a.opened.localeCompare(b.opened)),
      defects: { ...defects[0], common },
    };
  }
}

const sum = (rows: Entry[]) => ({
  total: rows.length,
  open: rows.filter((r) => !r.closed).length,
});

export function tally(rows: Entry[]): Tally[] {
  const by = new Map<string, Tally>();
  for (const r of rows) {
    const t = by.get(r.type) ?? { type: r.type, total: 0, open: 0 };
    t.total += 1;
    if (!r.closed) t.open += 1;
    by.set(r.type, t);
  }
  return [...by.values()].sort(
    (a, b) => b.total - a.total || a.type.localeCompare(b.type),
  );
}
