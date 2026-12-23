import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { match, parsePlace, searchWord, type Row } from './parking.match';

const BASE =
  'https://services6.arcgis.com/hM5ymMLbxIyWTjn2/arcgis/rest/services';
export const FILES = [
  {
    year: 2025,
    service: 'Parking_Tickets_2025',
    item: '94de647ee4324a38a8da638d5cee7271',
  },
  {
    year: 2024,
    service: 'Parking_Ticket_Data_2024',
    item: 'b47f60f9668044dbb172c87ff54fac96',
  },
  {
    year: 2023,
    service: 'Parking_Tickets_2023',
    item: '50072e1be28f4c99a008d0a0aaf3fbe2',
  },
] as const;

export const SOURCE = {
  title: 'City of Mississauga, Parking Tickets 2023, 2024 and 2025',
  url: `https://data.mississauga.ca/datasets/${FILES[0].item}`,
  termsUrl:
    'https://www.arcgis.com/sharing/rest/content/items/961c790805c14d8da258ec91bf4117e3/data',
  years: FILES.map((f) => f.year),
};

export interface ParkingHistory {
  status: 'found' | 'choose' | 'none' | 'not_an_address';
  address: string | null;
  source: typeof SOURCE & { readAt: string };
  total: number;
  years: { year: number; total: number }[];
  offences: {
    text: string;
    total: number;
    years: Record<number, number>;
    last: string | null;
  }[];
  choices: { address: string; notices: number }[];
}

const KEEP_MS = 6 * 3_600_000;
const KEEP_MAX = 500;
const PAGE = 1000;

interface Reply {
  error?: { message?: string };
  exceededTransferLimit?: boolean;
  features?: {
    attributes: {
      LOCATIONDESC1: string | null;
      VIODESCRIPTION: string | null;
      n: number;
      last: number | null;
    };
  }[];
}

/** Reads the city's own open files at the moment of the question. Nothing is copied to our database. */
@Injectable()
export class ParkingService {
  private readonly log = new Logger(ParkingService.name);
  private readonly cache = new Map<string, { at: number; rows: Row[] }>();

  async history(q: string): Promise<ParkingHistory> {
    const asked = parsePlace(q);
    const word = asked ? searchWord(q, asked) : '';
    if (!asked || !word) return this.answer('not_an_address', new Date());
    const { rows, at } = await this.rows(asked.house, word);
    const m = match(asked, rows);
    if (!m.rows.length)
      return {
        ...this.answer(m.choices.length ? 'choose' : 'none', at),
        choices: m.choices,
      };

    const places = new Map<string, number>();
    const offences = new Map<string, ParkingHistory['offences'][number]>();
    for (const r of m.rows) {
      places.set(r.place, (places.get(r.place) ?? 0) + r.n);
      const key = r.offence.toUpperCase();
      const o = offences.get(key) ?? {
        text: r.offence,
        total: 0,
        years: {},
        last: null,
      };
      o.total += r.n;
      o.years[r.year] = (o.years[r.year] ?? 0) + r.n;
      if (r.last && (!o.last || r.last > o.last)) o.last = r.last;
      offences.set(key, o);
    }
    return {
      ...this.answer('found', at),
      address: [...places].sort((a, b) => b[1] - a[1])[0][0],
      total: m.rows.reduce((n, r) => n + r.n, 0),
      years: FILES.map((f) => ({
        year: f.year,
        total: m.rows
          .filter((r) => r.year === f.year)
          .reduce((n, r) => n + r.n, 0),
      })),
      offences: [...offences.values()].sort((a, b) => b.total - a.total),
      choices: m.choices,
    };
  }

  private answer(status: ParkingHistory['status'], at: Date): ParkingHistory {
    return {
      status,
      address: null,
      source: { ...SOURCE, readAt: at.toISOString() },
      total: 0,
      years: [],
      offences: [],
      choices: [],
    };
  }

  private async rows(
    house: number,
    word: string,
  ): Promise<{ rows: Row[]; at: Date }> {
    const key = `${house} ${word}`;
    const kept = this.cache.get(key);
    if (kept && Date.now() - kept.at < KEEP_MS)
      return { rows: kept.rows, at: new Date(kept.at) };
    try {
      const rows = (
        await Promise.all(FILES.map((f) => this.year(f, house, word)))
      ).flat();
      const at = Date.now();
      if (this.cache.size >= KEEP_MAX)
        this.cache.delete(this.cache.keys().next().value as string);
      this.cache.set(key, { at, rows });
      return { rows, at: new Date(at) };
    } catch (err) {
      // One missing year would make every total wrong, so there is no partial answer.
      this.log.warn(`Mississauga ticket files: ${(err as Error).message}`);
      throw new ServiceUnavailableException(
        'The City of Mississauga file did not answer. Try again in a minute.',
      );
    }
  }

  private async year(
    file: (typeof FILES)[number],
    house: number,
    word: string,
  ): Promise<Row[]> {
    if (!Number.isInteger(house) || !/^[A-Z0-9]+$/.test(word))
      throw new Error('unsafe search');
    const body = new URLSearchParams({
      f: 'json',
      // The second form is a number with a letter, 90A. It also lets 900 in, and match() drops it.
      where: `UPPER(LOCATIONDESC1) LIKE '${house} %${word}%' OR UPPER(LOCATIONDESC1) LIKE '${house}_ %${word}%'`,
      groupByFieldsForStatistics: 'LOCATIONDESC1,VIODESCRIPTION',
      outStatistics: JSON.stringify([
        {
          statisticType: 'count',
          onStatisticField: 'ObjectId',
          outStatisticFieldName: 'n',
        },
        {
          statisticType: 'max',
          onStatisticField: 'ISSUEDATE',
          outStatisticFieldName: 'last',
        },
      ]),
      resultRecordCount: String(PAGE),
    });
    const res = await fetch(`${BASE}/${file.service}/FeatureServer/0/query`, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) throw new Error(`${file.year}: HTTP ${res.status}`);
    const data = (await res.json()) as Reply;
    if (data.error || !data.features)
      throw new Error(`${file.year}: ${data.error?.message ?? 'no rows'}`);
    if (data.exceededTransferLimit)
      throw new Error(`${file.year}: too many rows for ${house} ${word}`);
    return data.features.map(({ attributes: a }) => ({
      place: (a.LOCATIONDESC1 ?? '').replace(/\s+/g, ' ').trim(),
      offence: (a.VIODESCRIPTION ?? '').replace(/\s+/g, ' ').trim(),
      year: file.year,
      n: a.n,
      last: a.last ? new Date(a.last).toISOString().slice(0, 10) : null,
    }));
  }
}
