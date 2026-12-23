import { runCheck, type CheckInput } from './permit-check';
import { FIRST_LOT, ZONES, ZONE_CODES, housesOf, limitsOf, type Lot } from './zones';

const all = ['D-01', 'D-02', 'D-03', 'D-04', 'D-05', 'D-06', 'D-07', 'D-08'];
const plain: Partial<Lot> = { lane: 'no', corner: 'no', path: 'no', transit: 'no', private_road: 'no', next_to_houses: 'no', exception: 'no' };
const check = (lot: Lot | undefined, measurements: CheckInput['measurements'], more: Partial<CheckInput> = {}) =>
  runCheck({ documents: all, septic: false, condo: false, proposal: 'test', measurements, ...(lot ? { lot } : {}), ...more });
const result = (c: ReturnType<typeof check>, key: string) => c.rules.find((r) => r.key === key)?.result;

describe('zones of By-law 001-2021', () => {
  it('has the 20 residential zones, each house once', () => {
    expect(ZONE_CODES).toEqual(['RE', 'R1', 'R1A', 'R1B', 'R1C', 'R1D', 'R1E', 'R2', 'R2A', 'R3', 'R3A', 'R4', 'R4A', 'R5', 'R5A', 'RT1', 'RT2', 'RM1', 'RM2', 'RM3']);
    expect(new Set(ZONES.map((z) => z.zone + z.house)).size).toBe(ZONES.length);
    expect(housesOf('R4')).toEqual(['detached', 'semi']);
    expect(housesOf('RT1')).toEqual(['street_townhouse', 'block_townhouse']);
  });

  it('passes a house exactly at every limit and fails it past 10%, in every zone', () => {
    for (const z of ZONES) {
      const lot = { ...plain, corner: 'yes', zone: z.zone, house: z.house } as Lot;
      const l = limitsOf(lot, { coverage: z.lowAbove ?? z.coverage ?? undefined, height: z.height })!.limits;
      const at = { rearYardM: l.rear.limit, sideYardM: l.side.limit, frontYardM: l.front.limit, exteriorSideYardM: l.exterior!.limit, heightM: l.height.limit, ...(l.coverage ? { lotCoveragePct: z.lowAbove ?? l.coverage.limit } : {}) };
      const open = z.zone === 'R1E' ? ['frontYardM'] : z.house === 'street_townhouse' ? ['exteriorSideYardM'] : [];
      const good = check(lot, at);
      for (const key of Object.keys(at)) expect([z.zone, z.house, key, result(good, key)]).toEqual([z.zone, z.house, key, open.includes(key) ? 'review' : 'pass']);
      const bad = check(lot, { rearYardM: l.rear.limit * 0.89, frontYardM: l.front.limit * 0.89, heightM: l.height.limit + 0.1, sideYardM: 0.5 });
      for (const key of ['rearYardM', 'frontYardM', 'heightM', 'sideYardM']) expect([z.zone, z.house, key, result(bad, key)]).toEqual([z.zone, z.house, key, 'fail']);
      expect(good.ruleset.label).toContain(`${z.zone} zone`);
      expect(good.rules[0].clause).toContain(`(${z.zone})`);
    }
  });

  it('keeps the first lot of older applications as it was', () => {
    const old = check(undefined, { rearYardM: 4.8, sideYardM: 1.25, lotCoveragePct: 43.9, heightM: 8.6, parkingSpaces: 1, frontLandscapePct: 40 });
    expect(old.rules.map((r) => `${r.id} ${r.result}`)).toEqual(['Z-01 fail', 'Z-02 pass', 'Z-03 pass', 'Z-04 pass', 'Z-05 fail', 'Z-06 fail']);
    expect(old.zone).toMatchObject({ code: 'R3', house: 'Detached house' });
  });

  it('compares nothing when the zone is not known', () => {
    const c = check({ zone: 'unknown' }, { rearYardM: 1 });
    expect(c.rules).toEqual([]);
    expect(c.zone).toMatchObject({ code: null });
    expect(c.ruleset.label).not.toContain('zone');
    // Two kinds of house stand in R4: without the kind there is no row to use.
    expect(check({ zone: 'R4' }, {}).rules).toEqual([]);
    expect(check({ zone: 'R1' }, {}).zone?.house).toBe('Detached house');
  });

  it('uses the larger rear yard of a lot on a lane, and asks when nobody knows', () => {
    const at = (lane: 'yes' | 'no' | undefined) => result(check({ ...plain, zone: 'R3', lane } as Lot, { rearYardM: 8 }), 'rearYardM');
    expect([at('yes'), at('no'), at(undefined)]).toEqual(['fail', 'pass', 'review']);
    // The table does not mark R4, so even a lane leaves it to a person.
    expect(result(check({ ...plain, zone: 'R4', house: 'semi', lane: 'yes' } as Lot, { rearYardM: 8 }), 'rearYardM')).toBe('review');
  });

  it('widens the side yard beside a walkway and narrows it beside a neighbour', () => {
    const side = (lot: Partial<Lot>, m: number) => result(check({ ...plain, ...lot } as Lot, { sideYardM: m }), 'sideYardM');
    expect(side({ zone: 'R1', path: 'yes' }, 2)).toBe('fail');
    expect(side({ zone: 'R1', path: 'unsure' }, 2)).toBe('review');
    expect(side({ zone: 'R4', house: 'detached' }, 0.6)).toBe('review');
    expect(side({ zone: 'R4', house: 'detached' }, 0.5)).toBe('fail');
    expect(side({ zone: 'R5', house: 'semi' }, 0)).toBe('review');
    expect(check({ ...plain, zone: 'R5', house: 'semi' } as Lot, { sideYardM: 0 }).rules.find((r) => r.key === 'sideYardM')?.depends).toBe(true);
    expect(side({ zone: 'RM1', next_to_houses: 'yes' }, 5)).toBe('fail');
    expect(side({ zone: 'RM1' }, 5)).toBe('pass');
    expect([0, 3].map((m) => result(check({ ...plain, zone: 'RM1' } as Lot, { rearYardM: m }), 'rearYardM'))).toEqual(['review', 'fail']);
  });

  it('ties the height to the coverage and the coverage to the height', () => {
    const h = (lotCoveragePct: number | undefined) => result(check({ ...plain, zone: 'R2A' } as Lot, { heightM: 10.5, ...(lotCoveragePct ? { lotCoveragePct } : {}) }), 'heightM');
    expect([h(40), h(41), h(undefined)]).toEqual(['pass', 'fail', 'review']);
    const c = (heightM: number | undefined) => result(check({ ...plain, zone: 'R1E' } as Lot, { lotCoveragePct: 22, ...(heightM ? { heightM } : {}) }), 'lotCoveragePct');
    expect([c(9.5), c(9.6), c(undefined)]).toEqual(['pass', 'fail', 'review']);
  });

  it('asks a narrow lot for less landscaping and a transit area for no parking', () => {
    const green = (lotFrontageM: number, frontLandscapePct: number) => result(check({ ...plain, zone: 'R4', house: 'detached' } as Lot, { lotFrontageM, frontLandscapePct }), 'frontLandscapePct');
    expect([green(9, 40), green(9, 30), green(13, 40), green(5, 40)]).toEqual(['review', 'fail', 'fail', 'fail']);
    const c = check({ ...plain, zone: 'R3', transit: 'yes' } as Lot, { parkingSpaces: 0 });
    expect(result(c, 'parkingSpaces')).toBeUndefined();
    expect(c.zone?.notCompared.join()).toContain('Transit Station');
  });

  it('says which yards were not compared, and asks a new house for all of them', () => {
    const c = check({ ...plain, zone: 'R1A' } as Lot, { rearYardM: 8 });
    expect(c.zone?.notCompared).toEqual(['Front yard: no number was given.', 'Lot frontage: no number was given.', 'Lot area: no number was given.']);
    const house = check({ ...plain, zone: 'R1A' } as Lot, { rearYardM: 8 }, { kind: 'new_house' });
    expect(result(house, 'frontYardM')).toBe('review');
    expect(result(check({ ...plain, zone: 'R1A' } as Lot, { lotAreaM2: 500 }), 'lotAreaM2')).toBe('review');
  });

  it('keeps the explanations free of the wording of the by-law', () => {
    const text = JSON.stringify(ZONE_CODES.flatMap((zone) => housesOf(zone).map((house) => limitsOf({ zone, house }))));
    expect(text).not.toMatch(/\bshall\b|abuts|interior side lot line|whichever/i);
    expect(FIRST_LOT.zone).toBe('R3');
  });
});
