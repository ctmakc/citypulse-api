import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CONDITION_THEMES, DEFINITION_OF, KINDS, LAW_BY_WORK, MAX_KINDS, REFUSAL_THEMES, unitOf, workType, type Kind } from './case-kinds';
import {
  addressKey,
  bySize,
  countable,
  countThemes,
  departurePct,
  findStandard,
  partOf,
  score,
  standardOptions,
  SURE,
  toStats,
  whyClose,
  windowRows,
  type Asked,
  type CandidateRow,
  type FoundStandard,
  type StandardRow,
} from './cases.logic';
import { cityNote, whereToCheck } from './bylaw-refs';
import { failedStandards } from './from-check';
import { lawNotes, NOTE_CLAUSES, type AskedNumber, type LawClause } from './notes';
import type { AskedVarianceDto, FindStandardDto, SimilarDto, StandardsDto } from './dto/similar.dto';

const CLOSE = 6;
const REFUSED = 4;
/** Conditions and refusal grounds are counted over this many of the closest decisions. */
const NEIGHBOURS = 60;
/** Standards seen fewer times than this are left out: a handful of files says little about a city. */
const STANDARDS_MIN = 10;
const STANDARDS_SHOWN = 5;
// `varies`: fewer than SURE % of the files name the top number, so the list is a hint and not an answer.
/** The four tests, the power to set conditions, who may appeal and by when. */
const ALWAYS_LAW = [
  'planning-act:45(1)', 'planning-act:45(9)', 'planning-act:45(12)',
  // Divisional Court: how the four tests are to be applied. Our summary and a link, no names of the parties.
  'court:2005-canlii-24263', 'court:2026-onsc-805', 'court:2025-onsc-4334', 'court:2009-canlii-27819',
];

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

function standardMessage(found: FoundStandard | null, options: number, unit: string) {
  if (found?.basis === 'street') return `All ${found.files} earlier files on this street name ${found.value} ${unit}. Confirm it in the by-law.`;
  if (found) return `${found.agree} of ${found.files} earlier files with a close request name ${found.value} ${unit}. Confirm it in the by-law.`;
  if (options === 1) return 'Earlier files do not settle the standard. This is a number to check, not the answer: open the zoning by-law for this zone.';
  if (options) return 'Earlier files name different standards. These are options for a person to check, not the answer: open the zoning by-law for this zone.';
  return 'Standard not found in earlier decisions. Open the zoning by-law for this zone.';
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

  private readonly shared = new Map<string, Promise<unknown[]>>();
  private loaded?: string;

  /**
   * Queries every application repeats are kept until the base is replaced. The loader swaps the whole schema,
   * so the table's oid tells one base from the next.
   */
  private async readShared<T>(sql: string, ...args: unknown[]): Promise<T[]> {
    const key = JSON.stringify([sql, args]);
    let hit = this.shared.get(key) as Promise<T[]> | undefined;
    if (!hit) {
      hit = this.read<T>(sql, ...args);
      this.shared.set(key, hit);
      hit.catch(() => this.shared.delete(key));
    }
    return hit;
  }

  private async dropOldShared() {
    const [row] = await this.read<{ oid: string }>(`SELECT 'kb.decision'::regclass::oid::text AS oid`);
    if (row?.oid === this.loaded) return;
    this.shared.clear();
    this.loaded = row?.oid;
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

  /**
   * Standards named in earlier files of one city, most frequent first. The city's by-law is not in the base:
   * this tells a clerk what to look for, with the share of files behind each number.
   */
  async standards(dto: StandardsDto) {
    const rows = await this.read<{ kind: Kind; rule: string; unit: string; required: number; files: number; total: number }>(
      `WITH seen AS (
         SELECT v.kind, v.rule, v.unit, v.required, count(DISTINCT v.decision_id)::int AS files
         FROM kb.variance v JOIN kb.decision d ON d.id = v.decision_id
         WHERE lower(d.city) = lower($1) AND d.houses = $2 AND v.kind <> 'other'
         GROUP BY 1, 2, 3, 4)
       SELECT *, (sum(files) OVER (PARTITION BY kind, rule, unit))::int AS total FROM seen ORDER BY kind, files DESC, required`,
      dto.city,
      dto.building !== 'other',
    );
    const groups = new Map<string, { kind: Kind; label: string; rule: string; unit: string; files: number; varies: boolean; seen: { value: number; files: number; share: number }[] }>();
    for (const r of rows) {
      const key = `${r.kind} ${r.rule} ${r.unit}`;
      const g = groups.get(key) ?? { kind: r.kind, label: KINDS[r.kind], rule: r.rule, unit: r.unit, files: r.total, varies: r.files * 100 < SURE * r.total, seen: [] };
      if (g.seen.length < STANDARDS_SHOWN) g.seen.push({ value: r.required, files: r.files, share: Math.round((r.files / r.total) * 100) });
      groups.set(key, g);
    }
    return {
      city: dto.city,
      standards: [...groups.values()].filter((g) => g.files >= STANDARDS_MIN).sort((a, b) => b.files - a.files),
      note: 'Taken from earlier decisions, not from the by-law. The standard depends on the zone: confirm it in the by-law.',
    };
  }

  /**
   * The standard behind each requested number. One number is given only when earlier files settle it.
   * When they disagree, two or three numbers to check are listed; when there is nothing to go by, the answer says so.
   */
  async findStandards(dto: FindStandardDto) {
    await this.dropOldShared();
    const standards = await Promise.all(
      dto.requests.map(async (r) => {
        const rule = r.rule ?? (MAX_KINDS.includes(r.kind) ? 'max' : 'min');
        const unit = r.unit ?? unitOf(r.kind);
        const rows = await this.readShared<StandardRow>(
          `SELECT d.id, d.address, v.required::float8 AS required, v.proposed::float8 AS proposed, v.text,
                  d.file_no AS "fileNo", d.url, extract(year FROM coalesce(d.date, d.filed))::int AS year
           FROM kb.variance v JOIN kb.decision d ON d.id = v.decision_id
           WHERE lower(d.city) = $1 AND d.houses = $2 AND v.kind = $3 AND v.rule = $4 AND v.unit = $5
           ORDER BY d.id, v.required`,
          dto.city.toLowerCase(),
          dto.building !== 'other',
          r.kind,
          rule,
          unit,
        );
        const asked = { kind: r.kind, rule, proposed: r.proposed, text: r.text, address: dto.address };
        const known = r.kind !== 'other';
        const found = known ? findStandard(asked, rows) : null;
        const check = (value: number) => whereToCheck(dto.city, { kind: r.kind, unit, part: partOf(r.kind, r.text), value });
        const options = known && !found ? standardOptions(asked, rows).map((o) => ({ ...o, check: check(o.value) })) : [];
        return {
          kind: r.kind,
          label: KINDS[r.kind],
          rule,
          unit,
          proposed: r.proposed,
          status: found ? 'found' : options.length ? 'options' : 'not_found',
          found: !!found,
          standard: found?.value ?? null,
          basis: found && { type: found.basis, files: found.files, agree: found.agree, share: found.share },
          check: found && check(found.value),
          options,
          message: standardMessage(found, options.length, unit),
        };
      }),
    );
    return { city: dto.city, cityNote: cityNote(dto.city), standards };
  }

  async forPermit(tenantId: string, id: string) {
    const app = await this.prisma.permitApplication.findFirst({ where: { id, tenantId } });
    if (!app) throw new NotFoundException('Application not found');
    const { city, zone, variances, notes } = failedStandards(app.check);
    const answer = await this.similar({ city, zone, building: 'house', work: app.proposal, address: app.address, variances });
    return { ...answer, notes: [...answer.notes, ...notes] };
  }

  async similar(dto: SimilarDto) {
    const houses = dto.building !== 'other';
    await this.dropOldShared();
    const [base] = await this.readShared<{ cases: number; numbers: number; as_of: string }>(
      `SELECT (SELECT count(*)::int FROM kb.decision WHERE outcome <> 'unknown') AS cases,
              (SELECT count(DISTINCT decision_id)::int FROM kb.variance) AS numbers,
              (SELECT max(retrieved)::text FROM kb.source) AS as_of`,
    );
    const asked = dto.variances.map((v) => {
      const rule = v.rule ?? (MAX_KINDS.includes(v.kind) ? 'max' : 'min');
      return { ...v, rule, unit: v.unit ?? unitOf(v.kind), departure: departurePct(v.required, v.proposed, rule) ?? 0 };
    });
    const [variances, work, law, notes, sameAddress] = await Promise.all([
      Promise.all(asked.map((v) => this.oneVariance(v, dto, houses))),
      this.workStats(dto.work, houses),
      this.law(asked.map((v) => v.kind), dto.city, dto.zone, dto.work),
      this.notes(asked, dto.work),
      this.sameAddress(dto.city, dto.address),
    ]);
    const shown = [...variances.flatMap((v) => [...v.cases, ...v.refused]), ...sameAddress].map((c) => c.id);
    return {
      asOf: base.as_of,
      base: { cases: base.cases, withNumbers: base.numbers },
      variances,
      sameAddress,
      sources: await this.credits(shown),
      work,
      law,
      notes,
      decision: 'A person at the city decides. This is what happened in other files, not a prediction.',
    };
  }

  private async oneVariance(
    v: AskedVarianceDto & { rule: 'min' | 'max'; unit: string; departure: number },
    dto: SimilarDto,
    houses: boolean,
  ) {
    const label = KINDS[v.kind];
    const head = { kind: v.kind, label, required: v.required, proposed: v.proposed, unit: v.unit, rule: v.rule, departurePct: v.departure };
    const empty = { stats: null, cityStats: null, bySize: [], cases: [], refused: [], appeals: null, usualConditions: [], refusalThemes: [] };
    if (v.departure <= 0) return { ...head, ...empty, note: 'This number meets the standard: no variance is needed for it.' };

    const rows = await this.readShared<CandidateRow>(
      `SELECT DISTINCT ON (d.id) d.id, d.city, d.body, d.zone, d.building, d.houses, coalesce(d.date, d.filed)::text AS date, d.outcome, d.pick,
              v.required, v.proposed, v.unit, v.departure, d.variance_count,
              d.reasons IS NOT NULL AS has_reasons, cardinality(d.conditions) > 0 AS has_conditions
       FROM kb.variance v JOIN kb.decision d ON d.id = v.decision_id
       WHERE v.kind = $1 AND v.rule = $2 AND d.houses = $3 AND v.unit = $4 AND d.outcome IN ('approved', 'approved_conditions', 'refused')
       ORDER BY d.id, v.departure DESC`,
      v.kind,
      v.rule,
      houses,
      v.unit,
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
    // A new base may replace the old one between two queries: a file that is gone is left out.
    const still = (list: CandidateRow[]) => list.filter((r) => full.has(r.id));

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
      still(list).map((r) => full.get(r.id)!).map((f) => ({ id: f.id, url: f.url, texts: pick(f) }));

    const stats = toStats(near.rows, scope);
    return {
      ...head,
      stats,
      cityStats: home.length ? toStats(home, `${dto.city}, ${near.from}-${near.to}% past the standard`) : null,
      bySize: bySize(counted),
      appeals: toStats(appealed.rows, `Appeals, ${appealed.from}-${appealed.to}% past the standard: contested files only`),
      cases: still(close).map(view),
      refused: still(refused).map(view),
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
  /** Case texts are quoted from open data: the licences ask to name the source and link the licence next to them. */
  private async credits(ids: string[]) {
    if (!ids.length) return [];
    const rows = await this.read<{ title: string; url: string; license: string; licenseUrl: string | null }>(
      `SELECT s.title, s.url, s.license, s.license_url AS "licenseUrl" FROM kb.source s
       WHERE s.key IN (SELECT source FROM kb.decision WHERE id = ANY($1::text[])) ORDER BY s.records DESC`,
      [...new Set(ids)],
    );
    // Two sets of one dataset are named once.
    const once = rows.filter((r, i) => rows.findIndex((x) => x.url === r.url) === i);
    return once.map((r) => ({
      ...r,
      attribution: r.license.startsWith('Open Government Licence')
        ? `Contains information licensed under the ${r.license}`
        : `${r.license}, long texts shortened by CityPULSE`,
    }));
  }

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
    const rows = await this.readShared<{ outcome: 'approved' | 'approved_conditions' | 'refused'; city: string; n: number }>(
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
    const rows = await this.readShared<LawClause & { topics: string[] }>(
      `SELECT id, doc, clause, title, left(text, 1500) AS text, topics, edition, url FROM kb.clause
       WHERE id = ANY($1::text[]) OR $2 = ANY(topics) ORDER BY id`,
      ALWAYS_LAW,
      `city:${place}`,
    );
    const zoned = `zone:${(zone ?? '').toUpperCase()}`;
    const general = (c: { topics: string[] }) => !c.topics.some((t) => t.startsWith('zone:'));
    const words = LAW_BY_WORK.filter((w) => work && w.work.test(work)).map((w) => w.title);
    const picked = [
      ...rows.filter((c) => c.id === ALWAYS_LAW[0]),
      ...kinds.flatMap((k) => rows.filter((c) => c.topics.includes(k) && c.topics.includes(zoned)).slice(0, 2)),
      ...kinds.flatMap((k) => rows.filter((c) => c.topics.includes('definition') && DEFINITION_OF[k]?.test(c.title ?? '')).slice(0, 1)),
      ...words.flatMap((re) => rows.filter((c) => general(c) && !c.topics.includes('definition') && re.test(c.title ?? '')).filter((c, i, all) => all.findIndex((x) => x.title === c.title) === i).slice(0, 2)),
      ...ALWAYS_LAW.flatMap((id) => rows.filter((c) => c.id === id)),
    ];
    return [...new Map(picked.map((c) => [c.id, c])).values()]
      .slice(0, 10)
      .map((c) => ({ id: c.id, doc: c.doc, clause: c.clause, title: c.title, text: c.text, edition: c.edition, url: c.url }));
  }

  private async notes(asked: AskedNumber[], work?: string) {
    const rows = await this.readShared<LawClause>(
      `SELECT id, doc, clause, title, text, edition, url FROM kb.clause WHERE id = ANY($1::text[])`,
      NOTE_CLAUSES,
    );
    return lawNotes(asked, work, rows);
  }
}
