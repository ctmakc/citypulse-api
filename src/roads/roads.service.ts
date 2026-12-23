import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { splitStreet } from '../bylaw/address';
import { PrismaService } from '../prisma/prisma.service';
import { fits, nearest, parseCorner, streetKey, type Point } from './corner';

const CHOICES = 8;
/** The next corners along the street: a hole between two corners may be filed under either. */
const NEXT_CORNER = 300;
const COUNT_WITHIN = 500;
const COUNTS = 4;

export interface Report {
  at: string;
  type: string;
  status: string;
}
export interface TrafficCount {
  name: string;
  perDay: number;
  counted: string;
  metres: number;
}
export interface StreetSide {
  name: string;
  /** Nearest first. */
  counts: TrafficCount[];
  next: { corner: string; metres: number; reports: Report[] }[];
}
export interface Source {
  title: string;
  url: string;
  trafficTitle: string;
  trafficUrl: string;
  licence: string;
  licenceUrl: string;
  attribution: string;
  fileDate: string;
  firstReport: string;
  lastReport: string;
  reports: number;
  unplaced: number;
}
export interface CornerAnswer {
  status: 'found' | 'choose' | 'none' | 'not_a_corner';
  corner: string | null;
  source: Source;
  reports: Report[];
  /** In the order the visitor named them. */
  streets: StreetSide[];
  choices: { corner: string; reports: number }[];
}

interface Corner {
  id: number;
  a: string;
  b: string;
  points: Point[];
}

@Injectable()
export class RoadsService {
  constructor(private prisma: PrismaService) {}

  private async read<T>(sql: string, ...args: unknown[]): Promise<T[]> {
    try {
      return await this.prisma.$queryRawUnsafe<T[]>(sql, ...args);
    } catch (err) {
      if (/relation "rd\.|schema "rd"/.test((err as Error).message))
        throw new ServiceUnavailableException(
          'The city file is not loaded yet',
        );
      throw err;
    }
  }

  async source(): Promise<Source> {
    const [m] = await this.read<
      Pick<
        Source,
        'fileDate' | 'firstReport' | 'lastReport' | 'reports' | 'unplaced'
      >
    >(
      `SELECT file_date::text AS "fileDate", first_report AS "firstReport", last_report AS "lastReport", reports, unplaced FROM rd.meta`,
    );
    return {
      title: '311 Service Requests, Customer Initiated',
      url: 'https://open.toronto.ca/dataset/311-service-requests-customer-initiated/',
      trafficTitle: 'Traffic Volumes, Midblock',
      trafficUrl:
        'https://open.toronto.ca/dataset/traffic-volumes-midblock-vehicle-speed-volume-and-classification-counts/',
      licence: 'Open Government Licence – Toronto',
      licenceUrl: 'https://open.toronto.ca/open-data-license/',
      attribution:
        'Contains information licensed under the Open Government Licence – Toronto.',
      ...m,
    };
  }

  async corner(q: string): Promise<CornerAnswer> {
    const source = await this.source();
    const empty = {
      corner: null,
      source,
      reports: [],
      streets: [],
      choices: [],
    };
    const asked = parseCorner(q);
    if (!asked) return { status: 'not_a_corner', ...empty };

    const [k1, k2] = asked.map(streetKey);
    const [s1, s2] = asked.map(splitStreet);
    const rows = await this.read<Corner & { n: number }>(
      `SELECT c.id, c.a, c.b, c.points, (SELECT count(*)::int FROM rd.report r WHERE r.corner_id = c.id) AS n
         FROM rd.corner c WHERE (c.a_key = $1 AND c.b_key = $2) OR (c.a_key = $2 AND c.b_key = $1)
        ORDER BY n DESC, c.a, c.b`,
      k1,
      k2,
    );
    // The street named first goes first: that is the one with the pothole.
    const found = rows.flatMap((c) =>
      [
        { ...c, first: c.a, second: c.b },
        { ...c, first: c.b, second: c.a },
      ].filter(
        (x) =>
          streetKey(x.first) === k1 &&
          streetKey(x.second) === k2 &&
          fits(s1, x.first) &&
          fits(s2, x.second),
      ),
    );
    if (!found.length) return { status: 'none', ...empty };
    if (found.length > 1) {
      return {
        status: 'choose',
        ...empty,
        choices: found
          .slice(0, CHOICES)
          .map((c) => ({ corner: `${c.first} at ${c.second}`, reports: c.n })),
      };
    }
    const [c] = found;
    const [reports, one, two] = await Promise.all([
      this.reports([c.id]),
      this.side(c.first, c),
      this.side(c.second, c),
    ]);
    return {
      status: 'found',
      ...empty,
      corner: `${c.first} at ${c.second}`,
      reports: reports.map(({ at, type, status }) => ({ at, type, status })),
      streets: [one, two],
    };
  }

  private reports(ids: number[]) {
    return this.read<Report & { id: number }>(
      `SELECT corner_id AS id, at, type, status FROM rd.report WHERE corner_id = ANY($1::int[]) ORDER BY at DESC`,
      ids,
    );
  }

  private async side(name: string, from: Corner): Promise<StreetSide> {
    const key = streetKey(name);
    if (!from.points.length) return { name, counts: [], next: [] };
    const [counts, corners] = await Promise.all([
      this.read<{
        street: string;
        name: string;
        perDay: number;
        counted: string;
        lat: number;
        lon: number;
      }>(
        `SELECT street, name, per_day AS "perDay", counted::text, lat, lon FROM rd.traffic WHERE key = $1`,
        key,
      ),
      this.read<Corner>(
        `SELECT id, a, b, points FROM rd.corner WHERE (a = $1 OR b = $1) AND id <> $2 AND EXISTS (SELECT 1 FROM rd.report r WHERE r.corner_id = id)`,
        name,
        from.id,
      ),
    ]);
    const near = corners
      .filter((c) => c.points.length)
      .map((c) => ({
        ...c,
        metres: Math.round(nearest(from.points, c.points)),
      }))
      .filter((c) => c.metres <= NEXT_CORNER)
      .sort((a, b) => a.metres - b.metres);
    const reports = near.length
      ? await this.reports(near.map((c) => c.id))
      : [];
    return {
      name,
      counts: counts
        .filter((t) => fits(splitStreet(name), t.street))
        .map((t) => ({
          name: t.name,
          perDay: t.perDay,
          counted: t.counted,
          metres: Math.round(nearest(from.points, [[t.lat, t.lon]])),
        }))
        .filter((t) => t.metres <= COUNT_WITHIN)
        .sort((a, b) => a.metres - b.metres)
        .slice(0, COUNTS),
      next: near.map((c) => ({
        corner: c.a === name ? c.b : c.a,
        metres: c.metres,
        reports: reports
          .filter((r) => r.id === c.id)
          .map(({ at, type, status }) => ({ at, type, status })),
      })),
    };
  }
}
