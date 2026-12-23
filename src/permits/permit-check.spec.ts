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

  it('leaves a yard within 10% of the limit to a person, as the Planning Act allows', () => {
    const rear = (rearYardM: number) => rule(runCheck(input({ measurements: { rearYardM } })), 'Z-01');
    expect(rear(5.4)).toMatchObject({ result: 'review', nearLimit: { basis: 'Planning Act, s. 34 (1.4)' } });
    expect(rear(5.39).result).toBe('fail');
    expect(rear(6).nearLimit).toBeUndefined();
    // Height and coverage have no such rule.
    expect(rule(runCheck(input({ measurements: { heightM: 9.6 } })), 'Z-04').result).toBe('fail');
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

describe('numbers and documents from files', () => {
  const file = (over = {}) => ({ id: 'f-1', name: 'plan.pdf', version: 1, docId: 'D-08', doubt: null, values: {}, ...over });
  const rear = (value: number, more = {}) => ({ rearYardM: { value, quote: `REAR YARD ${value} m`, ...more } });

  it('uses a number from a file and names the file', () => {
    const r = rule(runCheck(input({ files: [file({ values: rear(4.8) })] })), 'Z-01');
    expect(r).toMatchObject({ result: 'fail', proposed: '4.8 m', valueFrom: 'file' });
    expect(r.sources).toEqual([{ from: 'file', name: 'plan.pdf', shown: '4.8 m', quote: 'REAR YARD 4.8 m' }]);
  });

  it('sends a difference between the form and a file to a person', () => {
    const r = rule(runCheck(input({ measurements: { rearYardM: 6.5 }, files: [file({ values: rear(4.8) })] })), 'Z-01');
    expect(r).toMatchObject({ result: 'review', proposed: 'form 6.5 m, plan.pdf 4.8 m' });
  });

  it('a number from a picture alone is never a result', () => {
    const r = rule(runCheck(input({ files: [file({ values: rear(6.4, { unsure: true }) })] })), 'Z-01');
    expect(r).toMatchObject({ result: 'review', proposed: '6.4 m, to confirm' });
    const typed = input({ measurements: { rearYardM: 6.4 }, files: [file({ values: rear(6.4, { unsure: true }) })] });
    expect(rule(runCheck(typed), 'Z-01').result).toBe('pass');
    typed.measurements.rearYardM = 9.4;
    expect(rule(runCheck(typed), 'Z-01').result).toBe('review');
  });

  it('the number a clerk confirmed ends the argument', () => {
    const r = runCheck(input({ measurements: { rearYardM: 6.5 }, confirmed: { rearYardM: 4.8 }, files: [file({ values: rear(6.5) })] }));
    expect(rule(r, 'Z-01')).toMatchObject({ result: 'fail', valueFrom: 'staff' });
  });

  it('counts an attached document and flags the doubtful and unknown ones', () => {
    const r = runCheck(input({ documents: [], files: [file(), file({ id: 'f-2', name: 'x.jpg', docId: 'D-07', doubt: 'look' }), file({ id: 'f-3', name: 'cat.png', docId: null })] }));
    expect(doc(r, 'D-08')).toMatchObject({ result: 'provided', files: [{ name: 'plan.pdf', doubt: null }] });
    expect(doc(r, 'D-07').files[0].doubt).toBe('look');
    expect(r.unsorted).toEqual([{ id: 'f-3', name: 'cat.png', doubt: 'The file matches no document on the list.' }]);
    expect(r.totals).toMatchObject({ files: 2, missing: 6 });
  });
});
