/** Street types as the city's file writes them. */
const TYPES: Record<string, string> = {
  AVENUE: 'AVE',
  AV: 'AVE',
  AVE: 'AVE',
  STREET: 'ST',
  STR: 'ST',
  ST: 'ST',
  ROAD: 'RD',
  RD: 'RD',
  DRIVE: 'DR',
  DR: 'DR',
  CRESCENT: 'CRES',
  CRES: 'CRES',
  CR: 'CRES',
  BOULEVARD: 'BLVD',
  BLVD: 'BLVD',
  COURT: 'CRT',
  CRT: 'CRT',
  CT: 'CRT',
  PLACE: 'PL',
  PL: 'PL',
  TRAIL: 'TRL',
  TRL: 'TRL',
  SQUARE: 'SQ',
  SQ: 'SQ',
  TERRACE: 'TER',
  TERR: 'TER',
  TER: 'TER',
  WAY: 'WAY',
  CIRCLE: 'CRCL',
  CIR: 'CRCL',
  CRCL: 'CRCL',
  GARDENS: 'GDNS',
  GDNS: 'GDNS',
  LANE: 'LANE',
  LN: 'LANE',
  GROVE: 'GRV',
  GRV: 'GRV',
  PARKWAY: 'PKWY',
  PKWY: 'PKWY',
  GATE: 'GT',
  GT: 'GT',
  HEIGHTS: 'HTS',
  HTS: 'HTS',
  CIRCUIT: 'CRCT',
  CRCT: 'CRCT',
  PATHWAY: 'PTWY',
  PTWY: 'PTWY',
  LINE: 'LINE',
  MEWS: 'MEWS',
  PATH: 'PATH',
  HILL: 'HILL',
  PARK: 'PK',
  PK: 'PK',
  VALE: 'VALE',
  WOOD: 'WOOD',
  WALK: 'WALK',
  RAMP: 'RAMP',
  GREEN: 'GRN',
  GRN: 'GRN',
};
const DIRS: Record<string, string> = {
  W: 'W',
  WEST: 'W',
  E: 'E',
  EAST: 'E',
  N: 'N',
  NORTH: 'N',
  S: 'S',
  SOUTH: 'S',
};

export interface Parts {
  houseFrom: number;
  houseTo: number;
  /** "A" in 340 A, "1/2" in 660 1/2, otherwise empty. */
  suffix: string;
  street: string;
  type: string;
  dir: string;
}

export const cleanStreet = (s: string) =>
  s
    .toUpperCase()
    .replace(/[.'’`]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();

const num = (s: string) => (/^\d{1,6}$/.test(s) ? Number(s) : NaN);

/** The house number as the file writes it: "500", "2398 A", "25-45", "660 1/2". */
export function parseHouse(
  raw: string,
): Pick<Parts, 'houseFrom' | 'houseTo' | 'suffix'> | null {
  const m =
    /^(\d{1,6})(?:\s+(1\/2|[A-Z]))?(?:\s*-\s*(\d{1,6})(?:\s+(?:1\/2|[A-Z]))?)?$/.exec(
      raw.trim().toUpperCase(),
    );
  if (!m) return null;
  const from = num(m[1]);
  const to = m[3] ? num(m[3]) : from;
  return {
    houseFrom: Math.min(from, to),
    houseTo: Math.max(from, to),
    suffix: m[3] ? '' : (m[2] ?? ''),
  };
}

/** "Don Mills Road East" -> DON MILLS / RD / E. A part the visitor left out is null. */
export function splitStreet(
  raw: string,
): Pick<Asked, 'street' | 'type' | 'dir'> {
  const words = cleanStreet(raw).split(' ').filter(Boolean);
  let dir: string | null = null;
  let type: string | null = null;
  if (words.length > 1 && DIRS[words[words.length - 1]])
    dir = DIRS[words.pop() as string];
  if (words.length > 1 && TYPES[words[words.length - 1]])
    type = TYPES[words.pop() as string];
  return { street: words.join(' '), type, dir };
}

export interface Asked {
  house: number;
  /** Set when the visitor typed a range, "25-45 Trudelle". */
  houseTo: number | null;
  suffix: string;
  street: string;
  /** null: the visitor left it out, so any type fits. */
  type: string | null;
  dir: string | null;
}

/** "Unit 5, 500 Dawes Road, Toronto M4B 2G1" -> 500 / DAWES / RD. Null when there is no house number and street. */
export function parseAddress(input: string): Asked | null {
  let s = input.toUpperCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  const unit =
    /\b(?:UNIT|APT|APARTMENT|SUITE|STE)\b\.?\s*#?\s*[A-Z0-9-]+|#\s*[A-Z0-9-]+/g;
  s = s.replace(unit, ' ').replace(/^[\s,]+/, '');
  s = s
    .split(',')[0]
    .replace(/\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  s = s.replace(
    / (TORONTO|ETOBICOKE|SCARBOROUGH|NORTH YORK|EAST YORK)( ON| ONTARIO)?$/,
    '',
  );
  const m =
    /^(\d{1,6})(?:\s*-\s*(\d{1,6}))?(?:\s*(1\/2|[A-Z])(?=\s))?\s+(.+)$/.exec(s);
  if (!m) return null;
  let house = num(m[1]);
  let houseTo = m[2] ? num(m[2]) : null;
  // Canada Post writes the unit first: 1205-500 Dawes Rd is unit 1205 of number 500.
  if (houseTo !== null && houseTo <= house) [house, houseTo] = [houseTo, null];
  const { street, type, dir } = splitStreet(m[4]);
  if (!/[A-Z0-9]/.test(street)) return null;
  return { house, houseTo, suffix: m[3] ?? '', street, type, dir };
}
