/**
 * The residential zones of City of Vaughan By-law 001-2021, as consolidated on 24 February 2026.
 * Only numbers, clause numbers and page numbers come from the by-law. Every explanation is in our
 * own words: the City does not allow its text to be stored.
 * Each number was compared by eye with tables 6-2, 7-3, 7-4, 7-5, 7-7 and 7-8 and section 4.19.1 on 22 December 2026.
 */
export const HOUSES = ['detached', 'semi', 'street_townhouse', 'block_townhouse', 'multi_unit'] as const;
export type House = (typeof HOUSES)[number];
export const HOUSE_NAME: Record<House, string> = {
  detached: 'Detached house', semi: 'Semi-detached house', street_townhouse: 'Townhouse on a street',
  block_townhouse: 'Townhouse in a block', multi_unit: 'Building with several units',
};

/** Facts about the lot that change a limit. Left out or "unsure": the limits that depend on it go to a person. */
export const LOT_QUESTIONS = ['lane', 'corner', 'path', 'transit', 'private_road', 'next_to_houses'] as const;
export type LotQuestion = (typeof LOT_QUESTIONS)[number];
export type LotAnswer = 'yes' | 'no' | 'unsure';
export type Lot = { zone: string; house?: House; exception?: LotAnswer } & Partial<Record<LotQuestion, LotAnswer>>;

export const LOT_QUESTION_TEXT: Record<LotQuestion | 'exception', string> = {
  lane: 'Is there a lane behind the lot that cars use to reach it?',
  corner: 'Is it a corner lot?',
  path: 'Does the side of the lot touch a walkway, a greenway or a stormwater pond?',
  transit: 'Is the lot in a Protected Major Transit Station Area?',
  private_road: 'Does the townhouse stand on a private road?',
  next_to_houses: 'Does the lot touch a residential zone other than RM1 and RM2?',
  exception: 'Does the zoning map show the letters EN or a number in brackets after the zone?',
};

export interface Row {
  zone: string; house: House; clause: string; page: number;
  frontage: number; area: number; perUnit?: true;
  front: number; rear: number; side: number; exterior: number;
  /** null: the table sets no limit. */
  coverage: number | null; height: number;
  /** Limits of a lot reached by a lane. `asked`: the table does not mark this cell, so a person decides. */
  lane?: { rear: number; frontage?: number; asked?: true };
  /** 3.5 m beside a walkway, a greenway or a stormwater pond. */
  path?: true;
  /** 0.6 m is enough when the neighbour keeps 1.2 m. */
  narrow?: true;
  /** Above this coverage the house may be 9.5 m high at most. */
  lowAbove?: number;
}

const T73 = { house: 'detached' as House, clause: '§7.2.2, Table 7-3', page: 109 };
const T74 = { house: 'detached' as House, clause: '§7.2.3, Table 7-4', page: 111 };
const T75 = { house: 'detached' as House, clause: '§7.2.4, Table 7-5', page: 112, narrow: true as const };
const T75S = { house: 'semi' as House, clause: '§7.2.4, Table 7-5', page: 112, perUnit: true as const };
const T77 = { clause: '§7.3.2, Table 7-7', page: 115, path: true as const, coverage: 50, height: 11 };
const T78 = { house: 'multi_unit' as House, clause: '§7.3.3, Table 7-8', page: 116, perUnit: true as const };

const townhouses = (zone: string): Row[] => [
  { zone, ...T77, house: 'street_townhouse', perUnit: true, frontage: 6, area: 162, front: 4.5, rear: 7.5, side: 1.2, exterior: 2.4, lane: { rear: 15, frontage: 5.5 } },
  { zone, ...T77, house: 'block_townhouse', frontage: 30, area: 162, front: 4.5, rear: 4.5, side: 1.5, exterior: 4.5 },
];

export const ZONES: Row[] = [
  { zone: 'RE', ...T73, frontage: 45, area: 4000, front: 15, rear: 15, side: 4.5, exterior: 10, coverage: null, height: 9.5 },
  { zone: 'R1', ...T73, frontage: 18, area: 420, front: 4.5, rear: 7.5, side: 1.2, exterior: 2.4, coverage: null, height: 9.5, lane: { rear: 13, frontage: 12 }, path: true },
  { zone: 'R1A', ...T73, frontage: 18, area: 540, front: 7.5, rear: 7.5, side: 1.5, exterior: 4.5, coverage: 40, height: 9.5, lane: { rear: 13, frontage: 12 }, path: true },
  { zone: 'R1B', ...T73, frontage: 18, area: 600, front: 9, rear: 12, side: 1.5, exterior: 4.5, coverage: 40, height: 11, lane: { rear: 13, frontage: 12 }, path: true },
  { zone: 'R1C', ...T73, frontage: 24, area: 950, front: 10, rear: 9, side: 1.5, exterior: 4.5, coverage: 35, height: 9.5, lane: { rear: 13, frontage: 12 } },
  { zone: 'R1D', ...T73, frontage: 24, area: 1400, front: 10, rear: 12, side: 1.5, exterior: 4.5, coverage: 35, height: 11, lane: { rear: 13, frontage: 12 } },
  { zone: 'R1E', ...T73, frontage: 30, area: 845, front: 9, rear: 7.5, side: 1.5, exterior: 9, coverage: 20, height: 11, lane: { rear: 13, frontage: 12 } },
  { zone: 'R2', ...T74, frontage: 15, area: 350, front: 3, rear: 6, side: 1.2, exterior: 2.4, coverage: 50, height: 11, path: true },
  { zone: 'R2A', ...T74, frontage: 15, area: 450, front: 4.5, rear: 7.5, side: 1.2, exterior: 4.5, coverage: 55, height: 11, lane: { rear: 13, frontage: 12 }, lowAbove: 40 },
  { zone: 'R3', ...T74, frontage: 12, area: 315, front: 4.5, rear: 6, side: 1.2, exterior: 2.4, coverage: 50, height: 9.5, lane: { rear: 13, frontage: 9 } },
  { zone: 'R3A', ...T74, frontage: 12, area: 320, front: 4.5, rear: 7.5, side: 1.2, exterior: 4.5, coverage: 55, height: 11, path: true, lowAbove: 40 },
  { zone: 'R4', ...T75, frontage: 9, area: 240, front: 4.5, rear: 7.5, side: 1.2, exterior: 4.5, coverage: 55, height: 11 },
  { zone: 'R4', ...T75S, frontage: 9, area: 240, front: 4.5, rear: 7.5, side: 1.2, exterior: 4.5, coverage: 55, height: 11, lane: { rear: 15, asked: true }, path: true, narrow: true },
  { zone: 'R4A', ...T75, frontage: 9, area: 225, front: 3, rear: 6, side: 1.2, exterior: 2.4, coverage: 55, height: 9.5 },
  { zone: 'R4A', ...T75S, frontage: 7.5, area: 165, front: 3, rear: 6, side: 1.2, exterior: 2.4, coverage: 55, height: 9.5, lane: { rear: 13, frontage: 5.5 } },
  { zone: 'R5', ...T75, frontage: 7.5, area: 225, front: 4.5, rear: 7.5, side: 1.2, exterior: 4.5, coverage: 60, height: 11 },
  { zone: 'R5', ...T75S, frontage: 7.5, area: 200, front: 4.5, rear: 7.5, side: 1.2, exterior: 4.5, coverage: 60, height: 11, lane: { rear: 15 }, path: true, narrow: true, lowAbove: 45 },
  { zone: 'R5A', ...T75, frontage: 9, area: 225, front: 3, rear: 7.5, side: 1.2, exterior: 2.4, coverage: 60, height: 9.5 },
  { zone: 'R5A', ...T75S, frontage: 6, area: 180, front: 3, rear: 7.5, side: 1.2, exterior: 2.4, coverage: 60, height: 9.5, lane: { rear: 13, frontage: 4 }, narrow: true },
  ...townhouses('RT1'),
  ...townhouses('RT2'),
  { zone: 'RM1', ...T78, frontage: 30, area: 100, front: 4.5, rear: 7.5, side: 1.2, exterior: 2.4, coverage: 50, height: 11 },
  { zone: 'RM2', ...T78, frontage: 30, area: 80, front: 4.5, rear: 7.5, side: 4.5, exterior: 4.5, coverage: null, height: 44 },
  { zone: 'RM3', ...T78, frontage: 30, area: 65, front: 7.5, rear: 7.5, side: 7.5, exterior: 7.5, coverage: null, height: 48 },
];
export const ZONE_CODES = [...new Set(ZONES.map((z) => z.zone))];
export const housesOf = (zone: string): House[] => ZONES.filter((z) => z.zone === zone).map((z) => z.house);

/** Applications sent before the form asked about the zone, and the samples of the demo. */
export const FIRST_LOT: Lot = { zone: 'R3', house: 'detached', lane: 'no', corner: 'no', path: 'no', transit: 'no', exception: 'no' };

/** The row of the table; undefined when the zone is not known or has no such house. */
export function rowOf(lot: Lot): Row | undefined {
  const rows = ZONES.filter((z) => z.zone === lot.zone);
  return lot.house ? rows.find((z) => z.house === lot.house) : rows.length === 1 ? rows[0] : undefined;
}

/** A limit that may apply instead. Between the two limits a person decides. */
export interface Maybe { limit: number; why: string; exactly?: true }
export interface Limit { limit: number; note?: string; relaxed?: Maybe[]; strict?: Maybe[] }
export interface Limits {
  rear: Limit; side: Limit; front: Limit; exterior?: Limit; coverage?: Limit; height: Limit; parking?: Limit; landscape?: Limit; frontage: Limit; area: Limit;
}
export interface Known { coverage?: number; height?: number; frontage?: number }

const OLD_LOT: Maybe = { limit: 0, why: 'An older lot can be smaller than the by-law asks of a new one. A person checks when it was created.' };

/** The limits for one lot, with what the answers and the other numbers change. Null when the row is not known. */
export function limitsOf(lot: Lot, known: Known = {}): { row: Row; limits: Limits; notCompared: string[] } | null {
  const row = rowOf(lot);
  if (!row) return null;
  const said = (q: LotQuestion): LotAnswer => lot[q] ?? 'unsure';
  const notCompared: string[] = [];
  const garage = !['RE', 'RM1', 'RM2', 'RM3'].includes(row.zone) ? 'A garage that faces the street has to stand 5.7 m back.' : undefined;

  const rear: Limit = { limit: row.rear };
  if (row.lane) {
    const { limit, why } = { limit: row.lane.rear, why: `With a lane behind the lot the by-law asks for ${row.lane.rear} m. A person checks how the lot is reached.` };
    if (said('lane') === 'yes' && !row.lane.asked) Object.assign(rear, { limit, note: 'The larger yard of a lot reached by a lane.' });
    else if (said('lane') !== 'no') rear.strict = [{ limit, why }];
  }
  if (row.zone === 'RM1') rear.relaxed = [{ limit: 0, exactly: true, why: 'Back-to-back townhouses share the rear wall and need no yard there. A person checks the plan.' }];

  const side: Limit = { limit: row.side };
  if (row.path && said('path') === 'yes') Object.assign(side, { limit: 3.5, note: 'The larger yard beside a walkway, a greenway or a stormwater pond.' });
  else {
    if (row.path && said('path') === 'unsure') side.strict = [{ limit: 3.5, why: 'Beside a walkway, a greenway or a stormwater pond the by-law asks for 3.5 m. A person checks the lot.' }];
    if (row.narrow) side.relaxed = [{ limit: 0.6, why: '0.6 m can be enough when the house next door stands 1.2 m or more from the line. A person checks the neighbour.' }];
  }
  if (row.house === 'semi') (side.relaxed ??= []).push({ limit: 0, exactly: true, why: 'No yard is needed where the two halves share a wall. A person checks the other side.' });
  if (row.zone === 'RM1' || row.zone === 'RM2') {
    if (said('next_to_houses') === 'yes') Object.assign(side, { limit: 7.5, note: 'The larger yard next to another residential zone.' });
    else if (said('next_to_houses') !== 'no') side.strict = [{ limit: 7.5, why: 'Next to another residential zone the by-law asks for 7.5 m. A person checks the lot.' }];
  }

  const front: Limit = { limit: row.front, ...(garage ? { note: garage } : {}) };
  if (row.zone === 'R1E') front.strict = [{ limit: Infinity, why: 'In R1E the front yard also has to keep 90% of its present depth. A person compares it with the survey.' }];

  let exterior: Limit | undefined;
  if (said('corner') !== 'no') {
    exterior = { limit: row.exterior, ...(garage ? { note: garage } : {}) };
    const road: Maybe = { limit: 3, why: 'For a townhouse beside a road or a lane the by-law also names 3 m. A person decides which limit applies.' };
    if (row.house === 'street_townhouse') {
      if (said('lane') === 'yes' || said('private_road') === 'yes') Object.assign(exterior, { limit: 4.5, relaxed: [road] });
      else exterior.strict = [...(said('lane') === 'no' && said('private_road') === 'no' ? [] : [{ limit: 4.5, why: 'With a lane or a private road the by-law asks for 4.5 m. A person checks the lot.' }]), road];
    } else if (row.house === 'block_townhouse') exterior.relaxed = [road];
  }

  let coverage: Limit | undefined;
  if (row.coverage === null) notCompared.push(`Lot coverage: the table sets no limit for ${row.zone}.`);
  else {
    coverage = { limit: row.coverage };
    if (row.zone === 'R1E') {
      if (known.height !== undefined && known.height <= 9.5) Object.assign(coverage, { limit: 23, note: 'The larger share for a house up to 9.5 m high.' });
      else if (known.height === undefined) coverage.relaxed = [{ limit: 23, why: '23% is allowed when the house is at most 9.5 m high. A person confirms the height.' }];
    }
  }

  const height: Limit = { limit: row.height };
  if (row.lowAbove) {
    if (known.coverage === undefined) height.strict = [{ limit: 9.5, why: `Above ${row.lowAbove}% lot coverage the limit is 9.5 m. A person confirms the coverage.` }];
    else if (known.coverage > row.lowAbove) Object.assign(height, { limit: 9.5, note: `The lower limit for lot coverage above ${row.lowAbove}%.` });
  }

  let parking: Limit | undefined;
  if (row.house === 'multi_unit') notCompared.push('Parking: the number depends on the units and visitors.', 'Landscaping: 10% of the lot, a person checks the plan.', 'Distances between buildings and the rules for towers.');
  else if (said('transit') === 'yes') notCompared.push('Parking: no minimum in a Protected Major Transit Station Area.');
  else parking = { limit: 2, ...(said('transit') === 'no' ? {} : { relaxed: [{ limit: 0, why: 'A Protected Major Transit Station Area has no minimum. A person checks where the lot is.' }] }) };

  let landscape: Limit | undefined;
  if (row.house !== 'multi_unit') {
    const f = known.frontage;
    landscape = { limit: 50, note: f !== undefined && f < 6 ? 'On a lot under 6 m wide all of it has to be soft: grass, plants or soil.' : 'At least 60% of it has to be soft: grass, plants or soil.' };
    // A narrow lot needs less, unless its driveway is circular. A person looks at the driveway.
    if (f !== undefined ? f >= 6 && f < 12 : lot !== FIRST_LOT) landscape.relaxed = [{ limit: 33, why: '33% is enough on a lot 6 to 12 m wide without a circular driveway. A person checks the plan.' }];
  }

  const lane = row.lane?.frontage;
  const frontage: Limit = { limit: lane && said('lane') === 'yes' ? lane : row.frontage, relaxed: [OLD_LOT], ...(row.perUnit && row.house !== 'multi_unit' ? { note: 'Counted for each unit.' } : {}) };
  const area: Limit = { limit: row.area, relaxed: [OLD_LOT], ...(row.perUnit || row.house === 'block_townhouse' ? { note: 'Counted for each unit.' } : {}) };
  if (row.house === 'street_townhouse' && said('lane') === 'yes') area.limit = 170;
  return { row, limits: { rear, side, front, exterior, coverage, height, parking, landscape, frontage, area }, notCompared };
}
