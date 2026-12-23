import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CONDITION_THEMES, DEFINITION_OF, KINDS, LAW_BY_WORK, MAX_KINDS, REFUSAL_THEMES, SETBACKS, workType, type Kind } from './case-kinds';
import {
  addressKey,
  bySize,
  countable,
  countThemes,
  departurePct,
  score,
  toStats,
  whyClose,
  windowRows,
  type Asked,
  type CandidateRow,
} from './cases.logic';
import { failedStandards } from './from-check';
import type { AskedVarianceDto, SimilarDto } from './dto/similar.dto';

const CLOSE = 6;
const REFUSED = 4;
/** Conditions and refusal grounds are counted over this many of the closest decisions. */
const NEIGHBOURS = 60;

interface FullRow {
  id: string;
  city: string;
  body: string;
  file_no: string | null;
  address: string | null;
  zone: string | null;
  date: string | null;
  filed: string | null;
  summary: string | null;
  outcome: string;
  outcome_text: string | null;
  conditions: string[];
  tests: Record<string, string> | null;
  reasons: string | null;
  url: string;
  url_kind: string;
}

export interface LawClause {
  id: string;
  doc: string;
  clause: string;
  title: string | null;
  text: string;
  edition: string | null;
  url: string;
}

@Injectable()
export class CasesService {
  constructor(private prisma: PrismaService) {}

  /** The base is loaded separately from the app: until then say so instead of failing with a 500. */
  private async read<T>(sql: string, ...args: unknown[]): Promise<T[]> {
    try {
      return await this.prisma.$queryRawUnsafe<T[]>(sql, ...args);
    } catch (err) {
      if (/relation "kb\.|schema "kb"|column .* does not exist/.test((err as Error).message)) {
        throw new ServiceUnavailableException('The case base is not loaded yet');
      }
      throw err;
    }
  }

  async sources() {
    const rows = await this.read<Record<string, unknown>>(
      `SELECT s.key, s.title, s.license, s.license_url AS "licenseUrl", s.url, s.retrieved::text, s.records, s.note,
              (SELECT count(*)::int FROM kb.decision d WHERE d.source = s.key AND d.outcome <> 'unknown') AS "withOutcome",
              (SELECT count(DISTINCT v.decision_id)::int FROM kb.variance v JOIN kb.decision d ON d.id = v.decision_id WHERE d.source = s.key) AS "withNumbers"
       FROM kb.source s ORDER BY s.records DESC`,
    );
    return { sources: rows, cases: rows.reduce((n, r) => n + Number(r.withOutcome), 0) };
  }

  async forPermit(tenantId: string, id: string) {
    const app = await this.prisma.permitApplication.findFirst({ where: { id, tenantId } });
    if (!app) throw new NotFoundException('Application not found');
    const { city, zone, variances } = failedStandards(app.check);
    return this.similar({ city, zone, building: 'house', work: app.proposal, address: app.address, variances });
  }

  async similar(dto: SimilarDto) {
    const houses = dto.building !== 'other';
    const [base] = await this.read<{ cases: number; numbers: number; as_of: string }>(
      `SELECT (SELECT count(*)::int FROM kb.decision WHERE outcome <> 'unknown') AS cases,
              (SELECT count(DISTINCT decision_id)::int FROM kb.variance) AS numbers,
              (SELECT max(retrieved)::text FROM kb.source) AS as_of`,
    );
    const asked = dto.variances.map((v) => {
      const rule = v.rule ?? (MAX_KINDS.includes(v.kind) ? 'max' : 'min');
      return { ...v, rule, departure: departurePct(v.required, v.proposed, rule) ?? 0 };
    });
    const [variances, work, law, notes, sameAddress] = await Promise.all([
      Promise.all(asked.map((v) => this.oneVariance(v, dto, houses))),
      this.workStats(dto.work, houses),
      this.law(asked.map((v) => v.kind), dto.city, dto.zone, dto.work),
      this.notes(asked),
      this.sameAddress(dto.city, dto.address),
    ]);
    return {
      asOf: base.as_of,
      base: { cases: base.cases, withNumbers: base.numbers },
      variances,
      sameAddress,
      work,
      law,
      notes,
      decision: 'A person at the city decides. This is what happened in other files, not a prediction.',
    };
  }

  private async oneVariance(
    v: AskedVarianceDto & { rule: 'min' | 'max'; departure: number },
    dto: SimilarDto,
    houses: boolean,
  ) {
    const label = KINDS[v.kind];
    const head = { kind: v.kind, label, required: v.required, proposed: v.proposed, rule: v.rule, departurePct: v.departure };
    const empty = { stats: null, cityStats: null, bySize: [], cases: [], refused: [], appeals: null, usualConditions: [], refusalThemes: [] };
    if (v.departure <= 0) return { ...head, ...empty, note: 'This number meets the standard: no variance is needed for it.' };

    const rows = await this.read<CandidateRow>(
      `SELECT DISTINCT ON (d.id) d.id, d.city, d.body, d.zone, d.building, d.houses, coalesce(d.date, d.filed)::text AS date, d.outcome, d.pick,
              v.required, v.proposed, v.unit, v.departure, d.variance_count,
              d.reasons IS NOT NULL AS has_reasons, cardinality(d.conditions) > 0 AS has_conditions
       FROM kb.variance v JOIN kb.decision d ON d.id = v.decision_id
       WHERE v.kind = $1 AND v.rule = $2 AND d.houses = $3 AND d.outcome IN ('approved', 'approved_conditions', 'refused')
       ORDER BY d.id, v.departure DESC`,
      v.kind,
      v.rule,
      houses,
    );
    if (!rows.length) return { ...head, ...empty, note: `The base has no decisions with numbers for this standard yet.` };

    const what = houses ? 'houses' : 'other buildings';
    const counted = rows.filter(countable);
    const near = windowRows(counted, v.departure);
    const scope = `${label}, ${near.from}-${near.to}% past the standard, ${what}, committee decisions`;
    const home = dto.city ? near.rows.filter((r) => r.city.toLowerCase() === dto.city!.toLowerCase()) : [];
    const appealed = windowRows(rows.filter((r) => r.body !== 'CoA'), v.departure);

    const question: Asked = { city: dto.city, zone: dto.zone, required: v.required, departure: v.departure };
    const ranked = rows.map((r) => ({ r, s: score(r, question) })).sort((a, b) => b.s - a.s).map((x) => x.r);
    const close = ranked.slice(0, CLOSE);
    const shown = new Set(close.map((r) => r.id));
    const refused = ranked.filter((r) => r.outcome === 'refused' && !shown.has(r.id)).slice(0, REFUSED);
    const approvedNear = ranked.filter((r) => r.outcome !== 'refused' && r.has_conditions).slice(0, NEIGHBOURS);
    const refusedNear = ranked.filter((r) => r.outcome === 'refused' && r.has_reasons).slice(0, NEIGHBOURS);
    const full = await this.full([...close, ...refused, ...approvedNear, ...refusedNear].map((r) => r.id));

    const view = (r: CandidateRow) => {
      const f = full.get(r.id)!;
      return {
        id: f.id,
        city: f.city,
        body: f.body,
        fileNo: f.file_no,
        address: f.address,
        zone: f.zone,
        date: f.date,
        filed: f.filed,
        summary: f.summary,
        required: r.required,
        proposed: r.proposed,
        unit: r.unit,
        departurePct: r.departure,
        otherVariances: r.variance_count - 1,
        outcome: f.outcome,
        outcomeText: f.outcome_text,
        reasons: f.reasons,
        tests: f.tests,
        conditions: f.conditions.slice(0, 8),
        url: f.url,
        urlKind: f.url_kind,
        why: whyClose(r, question, label),
      };
    };
    const texts = (list: CandidateRow[], pick: (f: FullRow) => string[]) =>
      list.map((r) => full.get(r.id)!).map((f) => ({ id: f.id, url: f.url, texts: pick(f) }));

    const stats = toStats(near.rows, scope);
    return {
      ...head,
      stats,
      cityStats: home.length ? toStats(home, `${dto.city}, ${near.from}-${near.to}% past the standard`) : null,
      bySize: bySize(counted),
      appeals: toStats(appealed.rows, `Appeals, ${appealed.from}-${appealed.to}% past the standard: contested files only`),
      cases: close.map(view),
      refused: refused.map(view),
      usualConditions: countThemes(CONDITION_THEMES, texts(approvedNear, (f) => f.conditions)).slice(0, 6),
      refusalThemes: countThemes(REFUSAL_THEMES, texts(refusedNear, (f) => [f.reasons ?? ''])).slice(0, 6),
      note:
        stats?.note ??
        (stats
          ? 'An outcome covers the whole file, with every variance in it. A high share does not decide this file.'
          : 'No committee decision this close in size. Read the cases below.'),
    };
  }

  private async full(ids: string[]): Promise<Map<string, FullRow>> {
    if (!ids.length) return new Map();
    const rows = await this.read<FullRow>(
      `SELECT id, city, body, file_no, address, zone, date::text, filed::text, summary, outcome, outcome_text, conditions, tests, reasons, url, url_kind
       FROM kb.decision WHERE id = ANY($1::text[])`,
      [...new Set(ids)],
    );
    return new Map(rows.map((r) => [r.id, r]));
  }

  /** Earlier files at the same address. An outcome of null means the source lists the file without its result. */
  private async sameAddress(city?: string, address?: string) {
    const key = addressKey(address);
    if (!city || !key) return [];
    const rows = await this.read<FullRow>(
      `SELECT id, file_no, address, date::text, filed::text, summary, outcome, outcome_text, reasons, url, url_kind, body FROM kb.decision
       WHERE address_key = $1 AND lower(city) = lower($2) ORDER BY coalesce(date, filed) DESC NULLS LAST LIMIT 8`,
      key,
      city,
    );
    return rows.map((r) => ({
      id: r.id,
      body: r.body,
      fileNo: r.file_no,
      address: r.address,
      date: r.date,
      filed: r.filed,
      summary: r.summary,
      outcome: r.outcome === 'unknown' ? null : r.outcome,
      reasons: r.reasons,
      url: r.url,
      urlKind: r.url_kind,
    }));
  }

  /** How files with the same kind of work ended, whatever numbers they asked for. */
  private async workStats(text: string | undefined, houses: boolean) {
    const type = workType(text);
    if (!type) return null;
    const rows = await this.read<{ outcome: 'approved' | 'approved_conditions' | 'refused'; city: string; n: number }>(
      `SELECT outcome, city, count(*)::int AS n FROM kb.decision
       WHERE work = $1 AND houses = $2 AND body = 'CoA' AND pick = 'random' AND outcome IN ('approved', 'approved_conditions', 'refused')
       GROUP BY outcome, city`,
      type.key,
      houses,
    );
    const list = rows.flatMap((r) => Array.from({ length: r.n }, () => ({ outcome: r.outcome, city: r.city })));
    const stats = toStats(list, `${type.label}, all sizes of variance, committee decisions`);
    return stats && { key: type.key, label: type.label, ...stats };
  }

  /** The clauses to read next to this file: the test, the standard of the zone, what its words mean, and rules for this kind of work. */
  private async law(kinds: Kind[], city?: string, zone?: string, work?: string): Promise<LawClause[]> {
    const place = (city ?? 'Vaughan').toLowerCase();
    const rows = await this.read<LawClause & { topics: string[] }>(
      `SELECT id, doc, clause, title, left(text, 1500) AS text, topics, edition, url FROM kb.clause
       WHERE 'minor_variance_tests' = ANY(topics) OR $1 = ANY(topics) ORDER BY id`,
      `city:${place}`,
    );
    const zoned = `zone:${(zone ?? '').toUpperCase()}`;
    const general = (c: { topics: string[] }) => !c.topics.some((t) => t.startsWith('zone:'));
    const words = LAW_BY_WORK.filter((w) => work && w.work.test(work)).map((w) => w.title);
    const picked = [
      ...rows.filter((c) => c.topics.includes('minor_variance_tests')).slice(0, 1),
      ...kinds.flatMap((k) => rows.filter((c) => c.topics.includes(k) && c.topics.includes(zoned)).slice(0, 2)),
      ...kinds.flatMap((k) => rows.filter((c) => c.topics.includes('definition') && DEFINITION_OF[k]?.test(c.title ?? '')).slice(0, 1)),
      ...words.flatMap((re) => rows.filter((c) => general(c) && !c.topics.includes('definition') && re.test(c.title ?? '')).filter((c, i, all) => all.findIndex((x) => x.title === c.title) === i).slice(0, 2)),
    ];
    return [...new Map(picked.map((c) => [c.id, c])).values()]
      .slice(0, 10)
      .map((c) => ({ id: c.id, doc: c.doc, clause: c.clause, title: c.title, text: c.text, edition: c.edition, url: c.url }));
  }

  /**
   * Ontario deems a minimum setback to be 90% of the by-law figure on most serviced
   * residential lots, so a small shortfall may need no variance at all. Both the rule
   * and the percentage are read from the base: without them there is no note.
   */
  private async notes(asked: { kind: Kind; required: number; proposed: number; departure: number }[]) {
    const setbacks = asked.filter((v) => SETBACKS.includes(v.kind) && v.departure > 0);
    if (!setbacks.length) return [];
    const rows = await this.read<LawClause>(
      `SELECT id, doc, clause, title, text, edition, url FROM kb.clause WHERE id IN ('planning-act:34(1.4)', 'oreg-545-06:1.1')`,
    );
    const act = rows.find((r) => r.id.startsWith('planning-act'));
    const percent = Number(rows.find((r) => r.id.startsWith('oreg'))?.text.match(/(\d+) per cent/)?.[1]);
    if (!act || !(percent > 50 && percent < 100)) return [];
    return setbacks
      .map((v) => ({ v, floor: Math.round(v.required * percent) / 100 }))
      .filter(({ v, floor }) => v.proposed >= floor)
      .map(({ v, floor }) => ({
        kind: v.kind,
        text:
          `${KINDS[v.kind]} of ${v.proposed} m may need no variance. The Planning Act sets the minimum setback at ${percent}% of the by-law figure, here ${floor} m. ` +
          'It does not apply in the Greenbelt, on lots without municipal water and sewer, or on land within 300 m of a railway or 120 m of a wetland, inland lake, the Great Lakes shoreline or a stream valley. Check the lot first.',
        clause: 'Planning Act s. 34(1.4) and (1.5), O. Reg. 545/06 s. 1.1, O. Reg. 254/23',
        url: act.url,
      }));
  }
}
