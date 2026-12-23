import { SHEETS, isBuilding, reviewTime, type Answers, type PermitKind, type ReviewTime } from './building';
import {
  ZONING_RULES,
  documentList,
  rulesetOf,
  zoningApplies,
  type Measurement,
  type ZoningRule,
} from './permit-rules';
import type { Extracted, ExtractedValues } from './read-numbers';

export type Values = Partial<Record<Measurement, number>>;
export type RuleResult = 'pass' | 'fail' | 'review';

export interface CheckInput {
  /** A minor variance when left out. */
  kind?: PermitKind;
  answers?: Answers;
  documents: string[];
  septic: boolean;
  condo: boolean;
  measurements: Values;
  proposal: string;
  /** Read on the plan by a clerk. */
  confirmed?: Values;
  files?: CheckedFile[];
}

/** One attached file as the check needs it. */
export interface CheckedFile {
  id: string;
  name: string;
  version: number;
  docId: string | null;
  /** Other documents whose title stands on a page of the same file. */
  also?: string[];
  /** Why a person has to look at the file; null when nothing is in doubt. */
  doubt: string | null;
  values: ExtractedValues;
}

/** One place a number was read from. */
export interface Source {
  from: 'staff' | 'form' | 'text' | 'file';
  /** File name. */
  name?: string;
  shown: string;
  quote: string | null;
}

export interface CheckResult {
  kind: PermitKind;
  ruleset: ReturnType<typeof rulesetOf>;
  /** Set by law for building permits. */
  review: ReviewTime | null;
  checkedAt: string;
  model: string | null;
  summary: string | null;
  /** What was read in the description, kept to run the comparison again without the model. */
  read: ExtractedValues;
  rules: {
    id: string;
    key: Measurement;
    rule: string;
    clause: string;
    sourceUrl: string;
    sourceNote: string;
    required: string;
    proposed: string;
    result: RuleResult;
    explanation: string;
    valueFrom: 'form' | 'text' | 'form and text' | 'staff' | 'file' | null;
    quote: string | null;
    /** The number is clear, the yard is within 10% of the limit: a person checks where the lot is. */
    nearLimit?: { basis: string; sourceUrl: string };
    sources: Source[];
  }[];
  documents: {
    id: string;
    name: string;
    basis: string;
    sourceUrl: string;
    whenText: string;
    /** 'ask': a person says whether this project needs it. */
    result: 'provided' | 'missing' | 'not-required' | 'ask';
    files: { id: string; name: string; version: number; doubt: string | null }[];
  }[];
  /** Files that match no document on the list. */
  unsorted: { id: string; name: string; doubt: string }[];
  totals: { pass: number; fail: number; review: number; missing: number; files: number; ask: number };
}

function show(n: number, unit: ZoningRule['unit']): string {
  if (unit === '%') return `${n}%`;
  return unit === 'm' ? `${n} m` : `${n} ${n === 1 ? 'space' : 'spaces'}`;
}

interface Found extends Source { value: number; sure: boolean; approximate: boolean; loose: boolean }

/** Plain comparison of numbers with the by-law. No model is involved here. */
export function runCheck(
  input: CheckInput,
  extracted: ExtractedValues = {},
  ai: { model: string | null; summary: string | null } = { model: null, summary: null },
): CheckResult {
  const files = input.files ?? [];
  const kind = input.kind ?? 'minor_variance';
  let heightFails = false;
  const rules = (zoningApplies(kind) ? ZONING_RULES : []).map((r) => {
    const read = (e: Extracted | undefined, from: 'text' | 'file', name?: string): Found[] =>
      e ? [{ from, ...(name ? { name } : {}), value: e.value, shown: show(e.value, r.unit) + (e.original ? ` (${e.original})` : ''), quote: e.quote, sure: !e.approximate && !e.unsure, approximate: !!e.approximate, loose: !!e.original || from === 'file' }] : [];
    const own = (n: number | undefined, from: 'form' | 'staff'): Found[] =>
      n === undefined ? [] : [{ from, value: n, shown: show(n, r.unit), quote: null, sure: true, approximate: false, loose: false }];
    const confirmed = own(input.confirmed?.[r.key], 'staff');
    const all = confirmed.length ? confirmed : [
      ...own(input.measurements[r.key], 'form'),
      ...read(extracted[r.key], 'text'),
      ...files.flatMap((f) => read(f.values[r.key], 'file', f.name)),
    ];
    const sure = all.filter((f) => f.sure);
    // A number from a picture is weaker than a typed one, but a difference is still worth a look.
    const compared = all.filter((f) => f.sure || f.from === 'file');
    const base = {
      id: r.id,
      key: r.key,
      rule: r.rule,
      clause: r.clause,
      sourceUrl: r.sourceUrl,
      sourceNote: r.sourceNote,
      required: `${r.kind === 'min' ? 'at least' : 'at most'} ${show(r.limit, r.unit)}`,
      quote: all.find((f) => f.from === 'text')?.quote ?? null,
      sources: all.map(({ from, name, shown, quote }) => ({ from, ...(name ? { name } : {}), shown, quote })),
    };
    const differ = compared.some((a) => compared.some((b) => Math.abs(a.value - b.value) > (a.loose || b.loose ? 0.02 : 0.001)));
    if (differ) {
      const places = new Set(compared.map((f) => f.from));
      return {
        ...base,
        proposed: compared.map((f) => `${f.from === 'file' ? f.name : f.from} ${f.shown}`).join(', '),
        result: 'review' as const,
        valueFrom: places.size === 2 && places.has('form') && places.has('text') ? ('form and text' as const) : ('file' as const),
        explanation: `${places.has('file') ? 'The numbers do not agree' : 'The form and the description give different numbers'}. A person has to confirm which one is right.`,
      };
    }
    const best = sure[0] ?? all[0];
    if (!best) {
      return {
        ...base,
        proposed: 'not stated',
        result: 'review' as const,
        valueFrom: null,
        explanation: ai.model
          ? `The check found no number for this in the form${files.length ? ', the files' : ''} or the description. A person confirms it on the site plan.`
          : 'The form has no number for this, and the description was not read. A person confirms it on the site plan.',
      };
    }
    if (!best.sure) {
      return {
        ...base,
        proposed: `${show(best.value, r.unit)}, ${best.approximate ? 'not exact' : 'to confirm'}`,
        result: 'review' as const,
        valueFrom: best.from,
        explanation: best.approximate
          ? 'The text does not give an exact number. A person confirms it on the site plan.'
          : best.from === 'file'
            ? 'The number was read from a picture or only in part. A person compares it with the file.'
            : 'Another number in the description could not be read. A person confirms this one on the site plan.',
      };
    }
    const ok = r.kind === 'min' ? best.value >= r.limit : best.value <= r.limit;
    if (!ok && r.key === 'heightM') heightFails = true;
    const gap = Math.round(Math.abs(best.value - r.limit) * 100) / 100;
    // Ontario lets a yard be up to 10% smaller without a variance, outside of a few areas.
    if (!ok && r.setback && best.value >= r.limit * 0.9 - 1e-9) {
      return {
        ...base,
        proposed: best.shown,
        result: 'review' as const,
        nearLimit: { basis: 'Planning Act, s. 34 (1.4)', sourceUrl: 'https://www.ontario.ca/laws/statute/90p13#BK55' },
        valueFrom: best.from,
        explanation: `${show(gap, r.unit)} below the minimum, but within 10% of it. Ontario law may allow this without a variance. It does not in the Greenbelt, on a lot without municipal water and sewer, or near a railway, a wetland or a shoreline. A person checks the lot.`,
      };
    }
    return {
      ...base,
      proposed: best.shown,
      result: ok ? ('pass' as const) : ('fail' as const),
      valueFrom: best.from === 'form' && sure.some((f) => f.from === 'text') ? ('form and text' as const) : best.from,
      explanation: ok
        ? 'Meets the standard.'
        : `${show(gap, r.unit)} ${r.kind === 'min' ? 'below the minimum' : 'above the maximum'}. ${isBuilding(kind) ? 'The Committee of Adjustment has to allow it before a building permit.' : 'A variance is needed and must be listed on the Variance Chart.'}`,
    };
  });

  const variance = !rules.length ? undefined : rules.some((r) => r.result === 'fail') ? true : rules.every((r) => r.result === 'pass') ? false : undefined;
  const holds = (id: string) => files.filter((f) => f.docId === id || f.also?.includes(id));
  const documents = documentList(kind, { septic: input.septic, condo: input.condo, answers: input.answers ?? {}, heightFails, variance }).map(({ needed, titles: _titles, ...d }) => {
    // Separate sheets add up to the set of construction drawings.
    const attached = d.id === 'construction_drawings' ? [...new Set([d.id, ...SHEETS].flatMap(holds))] : holds(d.id);
    return {
      ...d,
      result: attached.length || (needed !== false && input.documents.includes(d.id))
        ? ('provided' as const)
        : needed === undefined
          ? ('ask' as const)
          : needed
            ? ('missing' as const)
            : ('not-required' as const),
      files: attached.map(({ id, name, version, doubt }) => ({ id, name, version, doubt })),
    };
  });
  const unsorted = files
    .filter((f) => !f.docId)
    .map((f) => ({ id: f.id, name: f.name, doubt: f.doubt ?? 'The file matches no document on the list.' }));

  const n = (x: RuleResult) => rules.filter((r) => r.result === x).length;
  return {
    kind,
    ruleset: rulesetOf(kind),
    review: isBuilding(kind) ? reviewTime(kind) : null,
    checkedAt: new Date().toISOString(),
    model: ai.model,
    summary: ai.summary,
    read: extracted,
    rules,
    documents,
    unsorted,
    totals: {
      pass: n('pass'),
      fail: n('fail'),
      review: n('review'),
      missing: documents.filter((d) => d.result === 'missing').length,
      files: files.filter((f) => f.doubt || !f.docId).length,
      ask: documents.filter((d) => d.result === 'ask').length,
    },
  };
}
