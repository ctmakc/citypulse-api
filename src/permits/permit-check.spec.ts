import { runCheck, type CheckInput } from './permit-check';

const ALL_DOCS = ['D-01', 'D-02', 'D-03', 'D-04', 'D-05', 'D-06', 'D-07', 'D-08'];
const input = (over: Partial<CheckInput> = {}): CheckInput => ({
  documents: ALL_DOCS,
  septic: false,
  condo: false,
  measurements: {},
  proposal: '',
  ...over,
});
const rule = (r: ReturnType<typeof runCheck>, id: string) => r.rules.find((x) => x.id === id)!;
const doc = (r: ReturnType<typeof runCheck>, id: string) => r.documents.find((x) => x.id === id)!;

describe('zoning comparison', () => {
  it('fails a 4.8 m rear yard and cites the clause', () => {
    const z = rule(runCheck(input({ measurements: { rearYardM: 4.8 } })), 'Z-01');
    expect(z.result).toBe('fail');
    expect(z.clause).toContain('Table 7-4');
    expect(z.explanation).toContain('1.2 m below the minimum');
  });

  it('treats the limit itself as compliant', () => {
    const r = runCheck(input({ measurements: { rearYardM: 6, sideYardM: 1.2, lotCoveragePct: 50, heightM: 9.5, parkingSpaces: 2, frontLandscapePct: 50 } }));
    expect(r.totals).toMatchObject({ pass: 6, fail: 0, review: 0 });
  });

  it('sends a missing number to a person instead of passing it', () => {
    expect(runCheck(input()).totals.review).toBe(6);
  });

  it('sends a contradiction between form and text to a person', () => {
    const r = runCheck(input({ measurements: { rearYardM: 6.5 } }), { rearYardM: { value: 4.8, quote: '4.8 m' } });
    expect(rule(r, 'Z-01').result).toBe('review');
  });
});

describe('completeness', () => {
  it('reports the missing tree declaration', () => {
    const r = runCheck(input({ documents: ALL_DOCS.filter((d) => d !== 'D-07') }));
    expect(doc(r, 'D-07').result).toBe('missing');
    expect(r.totals.missing).toBe(1);
  });

  it('asks for conditional documents only when they apply', () => {
    const plain = runCheck(input());
    expect(['D-09', 'D-10', 'D-11'].map((d) => doc(plain, d).result)).toEqual(['not-required', 'not-required', 'not-required']);
    const special = runCheck(input({ septic: true, condo: true, measurements: { heightM: 10 } }));
    expect(['D-09', 'D-10', 'D-11'].map((d) => doc(special, d).result)).toEqual(['missing', 'missing', 'missing']);
  });
});

it('leaves an approximate number to a person', () => {
  const r = runCheck(input(), { heightM: { value: 9, quote: 'about 9 m high', approximate: true } });
  expect(rule(r, 'Z-04')).toMatchObject({ result: 'review', proposed: '9 m, not exact' });
});

it('says that the description was not read when no model answered', () => {
  const text = (model: string | null) =>
    runCheck({ measurements: {}, documents: [] } as never, {}, { model, summary: null }).rules[0].explanation;
  expect(text(null)).toContain('the description was not read');
  expect(text('some-model')).toContain('found no number');
});
