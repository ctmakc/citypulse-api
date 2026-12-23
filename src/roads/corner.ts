import { splitStreet } from '../bylaw/address';

export type Point = [lat: number, lon: number];
export type Street = ReturnType<typeof splitStreet>;

/** "Lake Shore", "Lakeshore" and "Saint Clair", "St Clair" are the same street to a visitor. */
export const streetKey = (raw: string): string =>
  splitStreet(raw)
    .street.replace(/^SAINT /, 'ST ')
    .replace(/ /g, '');

/** What the visitor left out fits anything. What was written has to match. */
export function fits(asked: Street, name: string): boolean {
  const s = splitStreet(name);
  return (
    (asked.type === null || asked.type === s.type) &&
    (asked.dir === null || asked.dir === s.dir)
  );
}

const TOWN =
  /^(TORONTO|ETOBICOKE|SCARBOROUGH|NORTH YORK|EAST YORK|YORK|ON|ONTARIO|CANADA|[A-Z]\d[A-Z]\s?\d[A-Z]\d)$/;

/** "Corner of Don Mills Road and Overlea Blvd, Toronto" -> both streets in the order they were named. */
export function parseCorner(input: string): [string, string] | null {
  const parts = input
    .replace(/\s+/g, ' ')
    .replace(/^\s*(the )?(corner|intersection) of /i, '')
    .split(/\s+(?:and|at|near|by|x)\s+|\s*[&/@+,;]\s*/i)
    .map((s) => s.trim())
    .map((s) =>
      s.replace(/ (toronto|etobicoke|scarborough|north york|east york)$/i, ''),
    )
    .filter((s) => /[a-z0-9]/i.test(s) && !TOWN.test(s.toUpperCase()));
  // A house number is an address. Numbered streets are written 5th or Fifth.
  if (parts.length !== 2 || parts.some((s) => /^\d+[a-z]?\s/i.test(s)))
    return null;
  return streetKey(parts[0]) && streetKey(parts[1])
    ? [parts[0], parts[1]]
    : null;
}

/** Metres between two points. Flat, which is exact enough inside one city. */
export function metres(p: Point, q: Point): number {
  const y = (p[0] - q[0]) * 111_195;
  const x = (p[1] - q[1]) * 111_195 * Math.cos((p[0] * Math.PI) / 180);
  return Math.hypot(x, y);
}
export const nearest = (from: Point[], to: Point[]): number =>
  Math.min(...from.flatMap((p) => to.map((q) => metres(p, q))));
