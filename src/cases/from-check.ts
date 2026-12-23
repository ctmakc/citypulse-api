import type { Kind } from './case-kinds';
import type { AskedVarianceDto } from './dto/similar.dto';
import type { Note } from './notes';

/** Read by name, not by rule number: a new zone may number its rules differently. */
const NAMES: [RegExp, Kind][] = [
  [/landscap/i, 'landscaping'],
  [/rear yard/i, 'rear_yard'],
  [/exterior side/i, 'exterior_side_yard'],
  [/side yard/i, 'side_yard'],
  [/front yard/i, 'front_yard'],
  [/coverage/i, 'lot_coverage'],
  [/height/i, 'height'],
  [/parking/i, 'parking'],
  [/frontage/i, 'lot_frontage'],
  [/lot area/i, 'lot_area'],
  [/floor (area|space)/i, 'floor_area'],
];

/** An older lot may be smaller than the by-law asks, so the check leaves these two to a person. Earlier files still help. */
const LOT_SIZE: Kind[] = ['lot_frontage', 'lot_area'];

interface StoredRule {
  rule?: string;
  result?: string;
  required?: string;
  proposed?: string;
  depends?: boolean;
  explanation?: string;
  clause?: string;
  sourceUrl?: string;
}

const firstNumber = (s: unknown) => (typeof s === 'string' ? Number(s.match(/\d+(\.\d+)?/)?.[0] ?? NaN) : NaN);

/** Turns the stored check of an application into a question to the case base. */
export function failedStandards(check: unknown): { city?: string; zone?: string; variances: AskedVarianceDto[]; notes: Note[] } {
  const c = (check ?? {}) as { ruleset?: { label?: string }; rules?: StoredRule[] };
  const notes: Note[] = [];
  const label = c.ruleset?.label ?? '';
  const variances = (c.rules ?? []).flatMap((r): AskedVarianceDto[] => {
    const kind = NAMES.find(([re]) => re.test(r.rule ?? ''))?.[1];
    const lotSize = r.result === 'review' && !!r.depends && !!kind && LOT_SIZE.includes(kind);
    if (r.result !== 'fail' && !lotSize) return [];
    const required = firstNumber(r.required);
    const proposed = firstNumber(r.proposed);
    if (!kind || !(required > 0) || !(proposed >= 0)) return [];
    if (lotSize) {
      if (proposed >= required) return [];
      if (r.explanation && r.clause && r.sourceUrl) notes.push({ kind, text: r.explanation, clause: r.clause, url: r.sourceUrl });
    }
    return [{ kind, required, proposed, rule: /at most/i.test(r.required ?? '') ? 'max' : 'min' }];
  });
  return {
    city: label.match(/City of ([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?= By-law|,|$)/)?.[1],
    zone: label.match(/\b([A-Z]{1,3}\d?[A-Z]?) zone\b/)?.[1],
    variances,
    notes,
  };
}
