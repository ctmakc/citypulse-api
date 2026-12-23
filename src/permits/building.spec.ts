import { BUILDING_DOCUMENTS } from './building-documents';
import { BUILDING_KINDS, CONDITIONS, QUESTIONS, addBusinessDays, documentsOf, holidays, type BuildingKind } from './building';
import { sheetsIn } from './files/read-file';
import { runCheck, type CheckInput } from './permit-check';

const check = (kind: BuildingKind, over: Partial<CheckInput> = {}) =>
  runCheck({ kind, answers: {}, documents: [], septic: false, condo: false, measurements: {}, proposal: '', ...over });
const doc = (r: ReturnType<typeof runCheck>, id: string) => r.documents.find((d) => d.id === id)?.result;
const file = (docId: string | null, also: string[] = []) => ({ id: 'f-1', name: 'set.pdf', version: 1, docId, also, doubt: null, values: {} });

describe('documents for a building permit', () => {
  it('every line has a source and a condition in our own words, and no text copied from the City', () => {
    for (const kind of BUILDING_KINDS) {
      expect(documentsOf(kind).length).toBeGreaterThan(9);
      for (const d of documentsOf(kind)) {
        expect(d.sourceUrl).toMatch(/^https:\/\//);
        expect(d).not.toHaveProperty('quote');
        expect(CONDITIONS[d.when]).toBeTruthy();
      }
    }
    expect(new Set(BUILDING_DOCUMENTS.map((d) => d.id)).size).toBe(BUILDING_DOCUMENTS.length);
  });

  it('every question decides about at least one document of its kind', () => {
    for (const q of QUESTIONS) for (const kind of q.kinds) {
      const used = new Set(documentsOf(kind).map((d) => d.when));
      expect([q.id, kind, [...(q.yes ?? []), ...(q.no ?? [])].some((c) => used.has(c))]).toEqual([q.id, kind, true]);
    }
  });

  it('an answer decides, no answer leaves it to a person', () => {
    expect(doc(check('deck'), 'tree_permit')).toBe('ask');
    expect(doc(check('deck', { answers: { trees: 'unsure' } }), 'tree_permit')).toBe('ask');
    expect(doc(check('deck', { answers: { trees: 'yes' } }), 'tree_permit')).toBe('missing');
    expect(doc(check('deck', { answers: { trees: 'no' } }), 'tree_permit')).toBe('not-required');
    expect(doc(check('deck', { answers: { professional: 'no' } }), 'schedule_1')).toBe('missing');
    expect(doc(check('demolition', { answers: { sewer: 'yes' } }), 'sewer_disconnection')).toBe('missing');
  });

  it('a document that is there counts even when nobody asked for it', () => {
    expect(doc(check('deck', { documents: ['survey'] }), 'survey')).toBe('provided');
  });

  it('one file with several sheets covers the drawings and each sheet', () => {
    const r = check('new_house', { files: [file('floor_plan', ['elevations'])] });
    expect(['construction_drawings', 'floor_plan', 'elevations', 'roof_plan'].map((id) => doc(r, id))).toEqual(['provided', 'provided', 'provided', 'ask']);
    expect(r.unsorted).toEqual([]);
  });
});

describe('zoning in a building permit', () => {
  it('a house that breaks a yard needs the decision of the committee', () => {
    const r = check('addition', { measurements: { rearYardM: 4.8 } });
    expect(r.rules[0]).toMatchObject({ result: 'fail' });
    expect(r.rules[0].explanation).toContain('before a building permit');
    expect(doc(r, 'minor_variance')).toBe('missing');
  });
  it('is unknown while a number is missing and not needed when all fit', () => {
    expect(doc(check('addition'), 'minor_variance')).toBe('ask');
    const fits = { rearYardM: 7, sideYardM: 1.5, lotCoveragePct: 40, heightM: 8, parkingSpaces: 2, frontLandscapePct: 60 };
    expect(doc(check('addition', { measurements: fits }), 'minor_variance')).toBe('not-required');
  });
  it('is not compared for a deck, a secondary unit or a demolition', () => {
    for (const kind of ['deck', 'secondary_unit', 'demolition'] as const) expect(check(kind, { measurements: { rearYardM: 1 } }).rules).toEqual([]);
    expect(doc(check('deck', { answers: { variance: 'yes' } }), 'minor_variance')).toBe('missing');
  });
});

describe('time for the decision', () => {
  it('knows the Ontario holidays', () => {
    expect([...holidays(2027)].sort()).toEqual([
      '2027-01-01', '2027-02-15', '2027-03-26', '2027-03-29', '2027-05-24', '2027-07-01', '2027-09-06', '2027-10-11', '2027-11-11', '2027-12-25', '2027-12-26', '2027-12-27',
    ]);
    expect(holidays(2026).has('2026-05-18')).toBe(true); // the Monday before 25 May
    expect(holidays(2026).has('2026-04-03')).toBe(true);
    expect(holidays(2028).has('2028-05-22')).toBe(true);
  });
  it('counts from the next day and skips weekends and holidays', () => {
    // 22 December 2026 is a Tuesday: 23, 24, 28, 29, 30, 31, 4, 5, 6, 7.
    expect(addBusinessDays(new Date('2026-12-22T15:00:00Z'), 10)).toBe('2027-01-07');
    // Late evening in Toronto is already the next day in UTC.
    expect(addBusinessDays(new Date('2026-12-23T03:30:00Z'), 10)).toBe('2027-01-07');
    expect(addBusinessDays(new Date('2027-03-25T15:00:00Z'), 1)).toBe('2027-03-30');
  });
  it('gives 10 days for a house and 15 for a second unit', () => {
    expect(BUILDING_KINDS.map((k) => check(k).review?.days)).toEqual([10, 10, 10, 15, 10]);
  });
});

it('finds every sheet of a set by its title line', () => {
  const docs = documentsOf('new_house');
  expect(sheetsIn('A1 SITE PLAN\nsome text\nA2  Foundation Plan\nsee the roof plan for details\nFRONT ELEVATION', docs)).toEqual(['site_plan', 'foundation_plan', 'elevations']);
});
