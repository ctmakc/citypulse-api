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

describe('numbers in other units', () => {
  const text =
    "The back yard that remains is 19 feet deep, side yards are 4 ft, the building will be 32' 6\" tall, we keep room for three cars, the house covers 35 percent of the lot.";
  const read = verifyExtraction(
    {
      rearYardM: { value: 19, quote: '19 feet deep' },
      sideYardM: { value: 4, quote: 'side yards are 4' },
      heightM: { value: 32, quote: 'the building will be 32\' 6" tall' },
      lotCoveragePct: { value: 35, quote: 'covers 35 percent of the lot' },
      parkingSpaces: { value: 3, quote: 'three cars' },
    },
    text,
  );

  it('converts feet and inches in code and keeps the original', () => {
    expect(read.rearYardM).toMatchObject({ value: 5.79, original: '19 ft' });
    expect(read.sideYardM).toMatchObject({ value: 1.22, original: '4 ft' });
    expect(read.heightM).toMatchObject({ value: 9.91, original: '32 ft 6 in' });
    expect(read.lotCoveragePct?.value).toBe(35);
    expect(read.parkingSpaces?.value).toBe(3);
  });

  it('accepts a spelled count and feet with inches given as a decimal', () => {
    const t = 'Two parking spaces stay. The house becomes 31 feet 6 inches high.';
    const r = verifyExtraction({ parkingSpaces: { value: 'two', quote: 'Two parking spaces' }, heightM: { value: 31.5, quote: '31 feet 6 inches high' } }, t);
    expect(r).toMatchObject({ parkingSpaces: { value: 2 }, heightM: { value: 9.6, original: '31 ft 6 in' } });
  });

  it('compares the converted value with the by-law', () => {
    const r = runCheck(input({ proposal: text }), read);
    expect(rule(r, 'Z-01')).toMatchObject({ result: 'fail', proposed: '5.79 m (19 ft)' });
    expect(rule(r, 'Z-04').result).toBe('fail');
    expect(r.totals).toMatchObject({ pass: 3, fail: 2, review: 1 });
  });

  it('drops a length without a unit and a share without a percent sign', () => {
    expect(verifyExtraction({ rearYardM: { value: 19, quote: 'yard of 19' } }, 'It has a yard of 19 now.')).toEqual({});
    expect(verifyExtraction({ lotCoveragePct: { value: 35, quote: '35 m2' } }, 'covers 35 m2 in all')).toEqual({});
  });

  it('does not take a number that only follows the quote', () => {
    expect(verifyExtraction({ rearYardM: { value: 4, quote: 'the rear yard' } }, 'the rear yard 4 m')).toEqual({});
  });
});
