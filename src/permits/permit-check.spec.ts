import { runCheck, verifyExtraction, type CheckInput } from './permit-check';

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

describe('model output is verified against the applicant text', () => {
  const text = 'A rear addition that leaves 4.8 m to the rear lot line.\nTwo parking spaces stay.';

  it('keeps a value whose quote is in the text', () => {
    expect(verifyExtraction({ rearYardM: { value: 4.8, quote: 'leaves 4.8 m to the rear lot line' } }, text)).toEqual({
      rearYardM: { value: 4.8, quote: 'leaves 4.8 m to the rear lot line' },
    });
    expect(verifyExtraction({ parkingSpaces: { value: 2, quote: 'Two parking spaces' } }, text).parkingSpaces?.value).toBe(2);
  });

  it.each([
    ['an invented quote', { rearYardM: { value: 7, quote: 'leaves 7 m to the rear' } }],
    ['a number that is not in the quote', { rearYardM: { value: 6, quote: 'leaves 4.8 m to the rear lot line' } }],
    ['a number out of range', { lotCoveragePct: { value: 480, quote: '4.8 m' } }],
    ['a text value', { heightM: { value: '4.8', quote: '4.8 m' } }],
    ['a non-object', 'approved'],
  ])('drops %s', (_name, raw) => {
    expect(verifyExtraction(raw, text)).toEqual({});
  });
});
