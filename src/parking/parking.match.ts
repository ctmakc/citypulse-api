import { cleanStreet, parseAddress, type Asked } from '../bylaw/address';

/** One line of the city's answer: an address and an offence with their count. */
export interface Row {
  place: string;
  offence: string;
  year: number;
  n: number;
  last: string | null;
}

const CITY = /\s+(MISSISSAUGA|PORT CREDIT|STREETSVILLE)( ON| ONTARIO)?$/;

/** The same words the city's ticket file uses for a street, read by the common address parser. */
export function parsePlace(input: string): Asked | null {
  let s = input
    .toUpperCase()
    .split(',')[0]
    .replace(/\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // "3359 Mississauga Rd" keeps its street, "100 City Centre Dr Mississauga" loses the city.
  const cut = s.replace(CITY, '');
  if (/^\S+\s+\S/.test(cut)) s = cut;
  return parseAddress(s.replace(/\bPKY\b/g, 'PKWY'));
}

/** The part of a street name to search by: one word of plain letters, so nothing can leave the quotes. */
export function searchWord(input: string, asked: Asked): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]+/g, ' ');
  const words = new Set([
    ...asked.street.split(' '),
    ...raw.split(' ').filter((w) => asked.street.includes(w)),
  ]);
  const inFile = [...words].filter((w) => /^[A-Z0-9]{2,}$/.test(w));
  // O'KEEFE is typed OKEEFE as well: the longest whole word of the input that the file can hold.
  const typed = raw.split(' ').filter((w) => inFile.includes(w));
  return (
    (typed.length ? typed : inFile).sort((a, b) => b.length - a.length)[0] ?? ''
  );
}

const sameStreet = (a: Asked, b: Asked) =>
  a.house === b.house &&
  a.suffix === b.suffix &&
  cleanStreet(a.street) === cleanStreet(b.street) &&
  (a.type === null || a.type === b.type);

export interface Match {
  rows: Row[];
  /** Other places the same words fit: East and West, Road and Drive. With no rows, one has to be picked. */
  choices: { address: string; notices: number }[];
}

export function match(asked: Asked, rows: Row[]): Match {
  // "RD W" and "ROAD WEST" are one place, so rows are gathered by the parsed address, not by its spelling.
  const places = new Map<
    string,
    { type: string | null; dir: string | null; n: number; rows: Row[] }
  >();
  for (const r of rows) {
    const p = parsePlace(r.place);
    if (!p || !sameStreet(asked, p)) continue;
    const key = `${p.type ?? ''}|${p.dir ?? ''}`;
    const at = places.get(key) ?? { type: p.type, dir: p.dir, n: 0, rows: [] };
    at.n += r.n;
    at.rows.push(r);
    places.set(key, at);
  }
  const all = [...places.values()].sort((a, b) => b.n - a.n);
  const typed = asked.type ? all : all.filter((x) => x.type);
  const types = new Set(typed.map((x) => x.type));
  const name = (x: (typeof all)[number]) => ({
    address: spelling(x.rows),
    notices: x.n,
  });
  // Only full addresses can be picked, otherwise the same question would come back.
  if (types.size > 1) return { rows: [], choices: typed.map(name).slice(0, 8) };

  const dirs = all.filter((x) => x.dir);
  const plain = all.filter((x) => !x.dir);
  const sum = (xs: typeof all) => xs.reduce((n, x) => n + x.n, 0);
  const take = (xs: typeof all) => xs.flatMap((x) => x.rows);
  // A line without East or West belongs to the only direction this number has.
  if (dirs.length < 2) {
    const none = asked.dir && !dirs.some((x) => x.dir === asked.dir);
    return none
      ? { rows: [], choices: all.map(name) }
      : { rows: take(all), choices: [] };
  }
  if (asked.dir)
    return { rows: take(dirs.filter((x) => x.dir === asked.dir)), choices: [] };
  // The city mostly writes this place without a direction, so the others are named beside the answer.
  if (sum(plain) >= sum(dirs))
    return { rows: take(plain), choices: dirs.map(name) };
  return { rows: [], choices: dirs.map(name) };
}

/** The spelling the city uses most for these rows. */
function spelling(rows: Row[]): string {
  const by = new Map<string, number>();
  for (const r of rows) by.set(r.place, (by.get(r.place) ?? 0) + r.n);
  return [...by].sort((a, b) => b[1] - a[1])[0][0];
}
