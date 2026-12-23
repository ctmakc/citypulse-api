import { PARTS, type Kind, type Theme } from './case-kinds';

export type Outcome = 'approved' | 'approved_conditions' | 'refused';

/** A past decision next to one of its variances, as the search reads it. */
export interface CandidateRow {
  id: string;
  city: string;
  body: string;
  zone: string | null;
  building: string | null;
  houses: boolean;
  /** Decision date, or the filing date when the source gives no other. */
  date: string | null;
  outcome: Outcome;
  pick: string;
  required: number;
  proposed: number;
  unit: string;
  departure: number;
  variance_count: number;
  has_reasons: boolean;
  has_conditions: boolean;
}

/** How far the request goes past the standard, in percent of the standard. Negative means it complies. */
export function departurePct(required: number, proposed: number, rule: 'min' | 'max'): number | null {
  if (!Number.isFinite(required) || !Number.isFinite(proposed) || required <= 0) return null;
  const gap = rule === 'min' ? required - proposed : proposed - required;
  return Math.round((gap / required) * 1000) / 10;
}

/** Wilson 95% interval, in percent: honest about small samples where a plain share is not. */
export function wilson(hits: number, n: number): [number, number] {
  if (!n) return [0, 100];
  const z = 1.96;
  const p = hits / n;
  const d = 1 + (z * z) / n;
  const mid = p + (z * z) / (2 * n);
  const half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, Math.round(((mid - half) / d) * 100)), Math.min(100, Math.round(((mid + half) / d) * 100))];
}

/** Below this many decisions a share is shown as "6 of 8", never as a headline percentage. */
export const SMALL_SAMPLE = 20;

export interface Stats {
  sample: number;
  approved: number;
  refused: number;
  approvalPct: number;
  range: [number, number];
  small: boolean;
  scope: string;
  /** Where the counted decisions come from, most first. */
  cities: { city: string; count: number }[];
  note: string | null;
}

export function toStats(rows: { outcome: Outcome; city?: string }[], scope: string): Stats | null {
  if (!rows.length) return null;
  const refused = rows.filter((r) => r.outcome === 'refused').length;
  const approved = rows.length - refused;
  const small = rows.length < SMALL_SAMPLE;
  const perCity = new Map<string, number>();
  for (const { city } of rows) if (city) perCity.set(city, (perCity.get(city) ?? 0) + 1);
  return {
    sample: rows.length,
    approved,
    refused,
    approvalPct: Math.round((approved / rows.length) * 100),
    range: wilson(approved, rows.length),
    small,
    scope,
    cities: [...perCity].map(([city, count]) => ({ city, count })).sort((a, b) => b.count - a.count),
    note: small ? `Only ${rows.length} decision${rows.length === 1 ? '' : 's'}: too few for a rate. Read the cases.` : null,
  };
}

/**
 * Decisions a share may be counted on: committee decisions taken without looking at the outcome.
 * Appeals and refusals added on purpose would bend the share, so they appear only in the lists.
 */
export const countable = (r: { pick: string; body: string }) => r.pick === 'random' && r.body === 'CoA';

/** Departures close to the asked one; widened step by step until there is something to count. */
export function windowRows<T extends { departure: number }>(rows: T[], departure: number): { rows: T[]; from: number; to: number } {
  let last = { rows: [] as T[], from: 0, to: 0 };
  for (const [share, floor] of [[0.25, 5], [0.5, 10], [0.8, 20]] as const) {
    const pad = Math.max(floor, departure * share);
    const from = Math.max(0, Math.round(departure - pad));
    const to = Math.round(departure + pad);
    last = { rows: rows.filter((r) => r.departure >= from && r.departure <= to), from, to };
    if (last.rows.length >= SMALL_SAMPLE) return last;
  }
  return last;
}

const BINS: [number, number | null][] = [[0, 10], [10, 20], [20, 30], [30, 50], [50, null]];

/** Approval by size of the departure: shows whether size matters at all for this standard. */
export function bySize(rows: { departure: number; outcome: Outcome }[]) {
  return BINS.map(([from, to]) => {
    const inBin = rows.filter((r) => r.departure > from && (to === null || r.departure <= to));
    const approved = inBin.filter((r) => r.outcome !== 'refused').length;
    return {
      from,
      to,
      sample: inBin.length,
      approved,
      approvalPct: inBin.length >= SMALL_SAMPLE ? Math.round((approved / inBin.length) * 100) : null,
    };
  }).filter((b) => b.sample > 0);
}

export interface Asked {
  city?: string;
  zone?: string;
  required: number;
  departure: number;
}

const zoneRoot = (z: string) => z.toUpperCase().match(/^[A-Z]+\d?/)?.[0] ?? '';

/** Higher is closer. Size first, then place, then how much the decision explains. */
export function score(row: CandidateRow, asked: Asked, today = new Date()): number {
  const size = 45 * Math.exp(-Math.abs(row.departure - asked.departure) / 12);
  const standard = 8 * Math.exp((-3 * Math.abs(row.required - asked.required)) / asked.required);
  const city = asked.city && row.city.toLowerCase() === asked.city.toLowerCase();
  const zone = asked.zone && row.zone && zoneRoot(asked.zone) === zoneRoot(row.zone);
  const years = row.date ? Math.max(0, (today.getTime() - Date.parse(row.date)) / 31_557_600_000) : 15;
  return (
    size +
    standard +
    (city ? 18 : 0) +
    (zone ? (city ? 12 : 3) : 0) +
    (row.has_reasons ? 7 : 0) +
    (row.has_conditions ? 3 : 0) +
    Math.max(0, 6 - years / 2) +
    // With one variance the outcome is about that variance; with nine it is not.
    8 / row.variance_count
  );
}

export function whyClose(row: CandidateRow, asked: Asked, label: string): string {
  const parts = [`${label.toLowerCase()} ${row.departure}% past the standard, yours is ${asked.departure}%`];
  if (asked.city && row.city.toLowerCase() === asked.city.toLowerCase()) parts.push('same city');
  if (asked.zone && row.zone && asked.zone.toUpperCase() === row.zone.toUpperCase() && parts.length > 1) parts.push(`same zone ${row.zone}`);
  if (row.variance_count === 1) parts.push('the only variance in that file');
  else parts.push(`one of ${row.variance_count} variances in that file`);
  return parts.join(', ');
}

/** Counts how many texts mention each theme, with one real example per theme. */
export function countThemes(themes: Theme[], items: { texts: string[]; url: string; id: string }[]) {
  return themes
    .map((t) => {
      const hits = items.flatMap((i) => {
        const text = i.texts.find((x) => t.re.test(x));
        return text ? [{ text, url: i.url, id: i.id }] : [];
      });
      return { key: t.key, label: t.label, count: hits.length, of: items.length, example: hits[0]?.text.slice(0, 400) ?? '', url: hits[0]?.url ?? '' };
    })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);
}

const STREET: Record<string, string> = {
  avenue: 'ave', av: 'ave', boulevard: 'blvd', circle: 'cir', crcl: 'cir', court: 'crt', ct: 'crt', crescent: 'cres', cr: 'cres', drive: 'dr',
  gardens: 'gdns', gate: 'gt', grove: 'grv', heights: 'hts', highway: 'hwy', lane: 'ln', parkway: 'pkwy', place: 'pl', road: 'rd', square: 'sq',
  street: 'st', terrace: 'ter', terr: 'ter', trail: 'trl', north: 'n', south: 's', east: 'e', west: 'w',
};

/** "57 Randolph Road, Vaughan" and "57 RANDOLPH RD" are the same place. Null when there is no house number to rely on. */
export function addressKey(address: string | null | undefined): string | null {
  const words = (address ?? '').split(',')[0].toLowerCase().replace(/[^a-z0-9 '-]/g, ' ').trim().split(/\s+/);
  if (words.length < 2 || !/^\d+[a-z]?$/.test(words[0])) return null;
  return words.map((w, i) => (i > 1 ? (STREET[w] ?? w) : w)).join(' ');
}

/** One standard named in an earlier file, next to what that file asked for. */
export interface StandardRow {
  id: string;
  address: string | null;
  required: number;
  proposed: number;
  text: string | null;
  fileNo?: string | null;
  url?: string;
  year?: number | null;
}

export interface FoundStandard {
  value: number;
  /** street: every earlier file on the street names it. similar: nearly every file that asked for a close number names it. */
  basis: 'street' | 'similar';
  files: number;
  agree: number;
  share: number;
}

/** A number to check when earlier files do not agree. Never the answer. */
export interface StandardOption {
  value: number;
  /** Files of the city on the same subject that name this number, out of `of`. */
  files: number;
  of: number;
  share: number;
  /** Year of the latest file that names it. */
  lastYear: number | null;
  example: { fileNo: string; url: string } | null;
}

interface AskedStandard { kind: Kind; rule: string; proposed: number; text?: string; address?: string }

/** Share of close files that must name the same number before it is given as the standard. */
export const SURE = 98;
const STREET_FILES = 3;
const SIMILAR_FILES = 20;
/** So many close files are enough to doubt what the street says. */
const DOUBT_FILES = 5;
const OPTIONS_MAX = 3;
const OPTIONS_LEAST = 2;
const OPTION_WEIGHT = 0.1;
const OPTION_FILES = 3;

export const partOf = (kind: Kind, text: string | null | undefined) => PARTS[kind]?.find(([, re]) => re.test(text ?? ''))?.[0] ?? '';
export const streetKey = (address: string | null | undefined) => addressKey(address)?.replace(/^\S+ /, '') ?? null;

/** Files that name each number, most frequent first. */
function countValues(rows: StandardRow[]) {
  const seen = new Map<number, Set<string>>();
  for (const r of rows) {
    const value = Math.round(r.required * 100) / 100;
    seen.set(value, (seen.get(value) ?? new Set()).add(r.id));
  }
  const list = [...seen].map(([value, ids]) => ({ value, files: ids.size })).sort((a, b) => b.files - a.files || a.value - b.value);
  return { list, files: list.reduce((n, v) => n + v.files, 0) };
}

/** Earlier files that can speak about this request: same subject, and a number the request does not meet. */
function pools(asked: AskedStandard, rows: StandardRow[]) {
  const part = partOf(asked.kind, asked.text);
  const same = rows.filter((r) => (asked.rule === 'max' ? asked.proposed > r.required : asked.proposed < r.required) && partOf(asked.kind, r.text) === part);
  const street = streetKey(asked.address);
  const near = asked.proposed * 0.2 + 0.05;
  return {
    rows: same,
    same: countValues(same),
    street: countValues(street ? same.filter((r) => streetKey(r.address) === street) : []),
    near: countValues(same.filter((r) => Math.abs(r.proposed - asked.proposed) <= near)),
  };
}

/**
 * The standard behind a request, told from earlier files of the same city, or null when they do not settle it.
 * A number the request already meets is never given: a variance would not be needed.
 */
export function findStandard(asked: AskedStandard, rows: StandardRow[]): FoundStandard | null {
  const { street, near } = pools(asked, rows);
  const top = near.list[0];
  if (street.files >= STREET_FILES && street.list.length === 1 && (near.files < DOUBT_FILES || top.value === street.list[0].value)) {
    return { value: street.list[0].value, basis: 'street', files: street.files, agree: street.files, share: 100 };
  }
  if (near.files >= SIMILAR_FILES && top.files * 100 >= SURE * near.files) {
    return { value: top.value, basis: 'similar', files: near.files, agree: top.files, share: Math.floor((top.files / near.files) * 100) };
  }
  return null;
}

/** Brampton publishes no dates, but the file number starts with the year: A14-046 is from 2014. */
const yearOf = (r: StandardRow) => {
  const m = /^A ?(\d{4}|\d{2})-/.exec(r.fileNo ?? '');
  return r.year ?? (m ? Number(m[1].length === 2 ? `20${m[1]}` : m[1]) : null);
};

/** Two or three numbers a clerk should check when earlier files disagree, most frequent first. */
export function standardOptions(asked: AskedStandard, rows: StandardRow[]): StandardOption[] {
  const p = pools(asked, rows);
  const weight = new Map<number, number>();
  for (const [pool, w] of [[p.street, 1], [p.near, 1], [p.same, 0.5]] as const) {
    for (const v of pool.list) weight.set(v.value, (weight.get(v.value) ?? 0) + (w * v.files) / (pool.files + 2));
  }
  const total = [...weight.values()].reduce((a, b) => a + b, 0);
  const onStreet = new Set(p.street.list.map((v) => v.value));
  const files = new Map(p.same.list.map((v) => [v.value, v.files]));
  return [...weight]
    .sort((a, b) => b[1] - a[1])
    .slice(0, OPTIONS_MAX)
    .filter(([value, w], i) => (i < OPTIONS_LEAST || w >= OPTION_WEIGHT * total) && ((files.get(value) ?? 0) >= OPTION_FILES || onStreet.has(value)))
    .map(([value]) => {
      const named = p.rows.filter((r) => Math.abs(r.required - value) < 0.005).sort((a, b) => (yearOf(b) ?? 0) - (yearOf(a) ?? 0));
      const last = named.find((r) => r.fileNo && r.url);
      const n = files.get(value) ?? 0;
      return { value, files: n, of: p.same.files, share: Math.round((n / p.same.files) * 100), lastYear: named[0] ? yearOf(named[0]) : null, example: last ? { fileNo: last.fileNo!, url: last.url! } : null };
    })
    .sort((a, b) => b.files - a.files);
}
