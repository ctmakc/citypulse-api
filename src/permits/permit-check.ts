import {
  DOCUMENT_RULES,
  RULESET,
  ZONING_RULES,
  type Measurement,
  type ZoningRule,
} from './permit-rules';
import type { ExtractedValues } from './read-numbers';

export type Values = Partial<Record<Measurement, number>>;
export type RuleResult = 'pass' | 'fail' | 'review';

export interface CheckInput {
  documents: string[];
  septic: boolean;
  condo: boolean;
  measurements: Values;
  proposal: string;
}

export interface CheckResult {
  ruleset: typeof RULESET;
  checkedAt: string;
  model: string | null;
  summary: string | null;
  rules: {
    id: string;
    rule: string;
    clause: string;
    sourceUrl: string;
    sourceNote: string;
    required: string;
    proposed: string;
    result: RuleResult;
    explanation: string;
    valueFrom: 'form' | 'text' | 'form and text' | null;
    quote: string | null;
  }[];
  documents: {
    id: string;
    name: string;
    basis: string;
    sourceUrl: string;
    whenText: string;
    result: 'provided' | 'missing' | 'not-required';
  }[];
  totals: { pass: number; fail: number; review: number; missing: number };
}

function show(n: number, unit: ZoningRule['unit']): string {
  if (unit === '%') return `${n}%`;
  return unit === 'm' ? `${n} m` : `${n} ${n === 1 ? 'space' : 'spaces'}`;
}

/** Plain comparison of numbers with the by-law. No model is involved here. */
export function runCheck(
  input: CheckInput,
  extracted: ExtractedValues = {},
  ai: { model: string | null; summary: string | null } = { model: null, summary: null },
): CheckResult {
  let heightFails = false;
  const rules = ZONING_RULES.map((r) => {
    const typed = input.measurements[r.key];
    const read = extracted[r.key];
    const required = `${r.kind === 'min' ? 'at least' : 'at most'} ${show(r.limit, r.unit)}`;
    const base = {
      id: r.id,
      rule: r.rule,
      clause: r.clause,
      sourceUrl: r.sourceUrl,
      sourceNote: r.sourceNote,
      required,
      quote: read?.quote ?? null,
    };
    if (typed !== undefined && read && !read.approximate && !read.unsure && Math.abs(typed - read.value) > (read.original ? 0.02 : 0.001)) {
      return {
        ...base,
        proposed: `form ${show(typed, r.unit)}, text ${show(read.value, r.unit)}${read.original ? ` (${read.original})` : ''}`,
        result: 'review' as const,
        valueFrom: 'form and text' as const,
        explanation: 'The form and the description give different numbers. A person has to confirm which one is right.',
      };
    }
    const value = typed ?? read?.value;
    if (value === undefined) {
      return {
        ...base,
        proposed: 'not stated',
        result: 'review' as const,
        valueFrom: null,
        explanation: ai.model
          ? 'The check found no number for this in the form or the description. A person confirms it on the site plan.'
          : 'The form has no number for this, and the description was not read. A person confirms it on the site plan.',
      };
    }
    if (typed === undefined && (read?.approximate || read?.unsure)) {
      return {
        ...base,
        proposed: `${show(value, r.unit)}, ${read.approximate ? 'not exact' : 'to confirm'}`,
        result: 'review' as const,
        valueFrom: 'text' as const,
        explanation: read.approximate
          ? 'The description does not give an exact number. A person confirms it on the site plan.'
          : 'Another number in the description could not be read. A person confirms this one on the site plan.',
      };
    }
    const ok = r.kind === 'min' ? value >= r.limit : value <= r.limit;
    if (!ok && r.key === 'heightM') heightFails = true;
    const gap = Math.round(Math.abs(value - r.limit) * 100) / 100;
    return {
      ...base,
      proposed: show(value, r.unit) + (typed === undefined && read?.original ? ` (${read.original})` : ''),
      result: ok ? ('pass' as const) : ('fail' as const),
      valueFrom:
        typed !== undefined && read ? ('form and text' as const) : typed !== undefined ? ('form' as const) : ('text' as const),
      explanation: ok
        ? 'Meets the standard.'
        : `${show(gap, r.unit)} ${r.kind === 'min' ? 'below the minimum' : 'above the maximum'}. A variance is needed and must be listed on the Variance Chart.`,
    };
  });

  const applies = {
    always: true,
    height: heightFails,
    septic: input.septic,
    condo: input.condo,
  };
  const documents = DOCUMENT_RULES.map((d) => ({
    id: d.id,
    name: d.name,
    basis: d.basis,
    sourceUrl: d.sourceUrl,
    whenText: d.whenText,
    result: !applies[d.when]
      ? ('not-required' as const)
      : input.documents.includes(d.id)
        ? ('provided' as const)
        : ('missing' as const),
  }));

  const n = (x: RuleResult) => rules.filter((r) => r.result === x).length;
  return {
    ruleset: RULESET,
    checkedAt: new Date().toISOString(),
    model: ai.model,
    summary: ai.summary,
    rules,
    documents,
    totals: {
      pass: n('pass'),
      fail: n('fail'),
      review: n('review'),
      missing: documents.filter((d) => d.result === 'missing').length,
    },
  };
}
