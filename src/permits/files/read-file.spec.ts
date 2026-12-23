import { DOCUMENT_RULES } from '../permit-rules';
import { cleanName, kindOf } from './file-kind';
import { linesOf, toPng } from './pdf.worker';
import { doubtOf } from './permit-files.service';
import { labelsOf, numbersIn, titleIn, valuesByWords, valuesFrom } from './read-file';

const PLAN = ['SITE PLAN', '27 Example Crescent', 'REAR YARD 4.80 m', 'SIDE YARD 1.25 m', 'SIDE YARD 1.40 m', 'HEIGHT 8.60 m', 'EXISTING REAR YARD 8.00 m', 'LOT COVERAGE 43.9 %', 'PARKING: 2 SPACES', 'SCALE 1:200', 'LOT DEPTH 32.0 m'].join('\n');

describe('document name', () => {
  it.each([
    ['CITY OF VAUGHAN\nTree Declaration Form\nMinor variance', 'D-07'],
    ['Structure Setback Chart', 'D-03'],
    ['PERMISSION TO ENTER & ACKNOWLEDGEMENT OF PUBLIC INFORMATION', 'D-05'],
    [PLAN, 'D-08'],
    ['Dear neighbour, here is my cat', null],
    ['Variance Chart\nSworn Declaration', null],
  ])('%s', (text, id) => expect(titleIn(text, DOCUMENT_RULES)).toBe(id));

  it('a mention further down does not outweigh the title', () => {
    expect(titleIn(`Variance Chart\n${'row of numbers '.repeat(20)}\nsee the site plan`, DOCUMENT_RULES)).toBe('D-01');
  });
});

describe('numbers on a drawing', () => {
  const { numbers } = numbersIn(PLAN);
  const label = (find: string, is: string) => ({ n: numbers.findIndex((c) => c.quote.includes(find)) + 1, is });
  const labels = [
    label('REAR YARD 4.80', 'rearYardM'), label('1.25', 'sideYardM'), label('1.40', 'sideYardM'), label('8.60', 'heightM'),
    label('8.00', 'other'), label('43.9', 'lotCoveragePct'), label('2 SPACES', 'parkingSpaces'),
  ];

  it('keeps the lines apart and leaves out what no standard needs', () => {
    expect(numbers.map((c) => c.quote)).toEqual([
      'REAR YARD 4.80 m', 'SIDE YARD 1.25 m', 'SIDE YARD 1.40 m', 'HEIGHT 8.60 m', 'EXISTING REAR YARD 8.00 m', 'LOT COVERAGE 43.9 %', 'PARKING: 2 SPACES',
    ]);
  });

  it('takes a value only when its own line says the same as the model', () => {
    const v = valuesFrom(labels, numbers, false);
    expect(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.value]))).toEqual({ rearYardM: 4.8, sideYardM: 1.25, heightM: 8.6, lotCoveragePct: 43.9, parkingSpaces: 2 });
    expect(v.rearYardM?.unsure).toBeUndefined();
    const wrong = labels.map((l) => (l.is === 'heightM' ? { ...l, is: 'rearYardM' } : l));
    expect(valuesFrom(wrong, numbers, false).heightM).toMatchObject({ value: 8.6, unsure: true });
    expect(valuesFrom(wrong, numbers, false).rearYardM?.value).toBe(4.8);
  });

  it('marks everything from a picture and everything after a skipped number', () => {
    expect(Object.values(valuesFrom(labels, numbers, true)).every((x) => x.unsure)).toBe(true);
    expect(Object.values(valuesFrom(labels.slice(1), numbers, false)).every((x) => x.unsure)).toBe(true);
  });

  it('keeps a plainly labelled number the model called something else, for a person to confirm', () => {
    const v = valuesFrom(labels.map((l) => (l.is === 'rearYardM' ? { ...l, is: 'other' } : l)), numbers, false);
    expect(v.rearYardM).toMatchObject({ value: 4.8, unsure: true });
    expect(v.heightM?.unsure).toBeUndefined();
  });

  it('remembers labels only, and only from a complete reply', () => {
    const all = numbers.map((_, i) => labels.find((l) => l.n === i + 1) ?? { n: i + 1, is: 'other' });
    const kept = labelsOf({ document: 'D-08', numbers: all, summary: '27 Example Crescent' }, numbers, DOCUMENT_RULES);
    expect(kept?.document).toBe('D-08');
    expect(JSON.stringify(kept)).not.toContain('Example');
    expect(valuesFrom(kept?.numbers, numbers, false)).toEqual(valuesFrom(all, numbers, false));
    expect(labelsOf({ document: 'D-08', numbers: all.slice(1) }, numbers, DOCUMENT_RULES)).toBeNull();
    expect(labelsOf({ document: 'D-08', numbers: all.map((l) => ({ ...l, is: 'other' })) }, numbers, DOCUMENT_RULES)).toBeNull();
    expect(labelsOf({ document: null, numbers: [] }, [], DOCUMENT_RULES)).toBeNull();
  });

  it('without the model reads plain labels for a person to confirm', () => {
    const v = valuesByWords(numbers);
    expect(v.rearYardM).toMatchObject({ value: 4.8, unsure: true });
    expect(v.sideYardM).toMatchObject({ value: 1.25, unsure: true });
  });
});

describe('files', () => {
  it('are judged by their bytes', () => {
    expect(kindOf(Buffer.from('%PDF-1.7'))).toBe('application/pdf');
    expect(kindOf(Buffer.from([255, 216, 255, 224]))).toBe('image/jpeg');
    expect(kindOf(Buffer.from('<svg onload=alert(1)>'))).toBeNull();
    expect(kindOf(Buffer.from('MZ'))).toBeNull();
    expect(cleanName('../../a"b\r\n<x>.pdf')).not.toMatch(/[/"\r\n<>]/);
  });

  it('a scan becomes a grey PNG of a bounded size', () => {
    const png = toPng({ data: new Uint8Array(3000 * 900 * 4).fill(200), width: 3000, height: 900 });
    expect(kindOf(png)).toBe('image/png');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1500, 450]);
  });

  it('labels side by side stay apart, a number under its label joins it', () => {
    const at = (str: string, x: number, y: number, width: number) => ({ str, transform: [10, 0, 0, 10, x, y], width, height: 10 });
    expect(linesOf([at('SIDE YARD', 0, 100, 50), at('REAR', 300, 100, 25), at('YARD', 328, 100, 25), at('4.80 m', 305, 86, 30), at('1.25 m', 52, 100, 30)]))
      .toEqual(['SIDE YARD 1.25 m', 'REAR YARD 4.80 m']);
  });
});

describe('doubts', () => {
  const f = (over: object, reading: object) => ({ docId: 'D-07', docFrom: 'title', status: 'READ' as const, reading: { docId: 'D-07', docFrom: 'title', note: null, ...reading } as never, ...over });
  it.each([
    [f({}, {}), null],
    [f({ docFrom: 'staff', docId: 'D-01' }, {}), null],
    [f({ docFrom: 'applicant', docId: 'D-01' }, {}), 'Sent as Variance Chart, but it looks like Tree Declaration Form.'],
    [f({ docFrom: 'model' }, { docFrom: 'model' }), 'The document type was recognised by the language model, not by its title.'],
    [f({ docFrom: 'applicant' }, { docId: null }), 'The name “Tree Declaration Form” was not found in the file.'],
    [f({ status: 'UNREAD' }, { note: 'No readable text was found in the file.' }), 'No readable text was found in the file.'],
  ])('%#', (file, expected) => expect(doubtOf(file as never)).toBe(expected));
});
