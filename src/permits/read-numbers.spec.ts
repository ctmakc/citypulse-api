import { runCheck } from './permit-check';
import { assignNumbers, byPosition, findNumbers, readingTask, skippedNumbers } from './read-numbers';

const values = (text: string) => findNumbers(text).map((c) => `${c.kind} ${c.value}`);
/** Labels the numbers in the order they appear, like the model does. */
const read = (text: string, ...is: string[]) => assignNumbers(is.map((k, i) => ({ n: i + 1, is: k })), findNumbers(text));

describe('numbers found in the description', () => {
  it.each([
    ['4.8 m to the rear', ['length 4.8']],
    ['4,8 metres to the rear', ['length 4.8']],
    ['a yard of 5 m 20 cm', ['length 5.2']],
    ['520 cm or 5,200 mm', ['length 5.2', 'length 5.2']],
    ['19 feet deep', ['length 5.79']],
    ['the yard is 18\'6" deep', ['length 5.64']],
    ['the yard is 18′ 6″ deep', ['length 5.64']],
    ['4\'-2" on the side', ['length 1.27']],
    ['19 ft 8 in deep', ['length 5.99']],
    ['3 feet and 9 inches', ['length 1.14']],
    ['19½ feet', ['length 5.94']],
    ['thirty-one feet six inches high', ['length 9.6']],
    ['nineteen and a half feet', ['length 5.94']],
    ['a 10-foot yard', ['length 3.05']],
    ['six metres', ['length 6']],
    ['fifty-two percent and 44%', ['share 52', 'share 44']],
    ['Forty-five per cent', ['share 45']],
    ['two cars', ['count 2']],
    ['one car in the garage', ['count 1']],
    ['2 parking spaces', ['count 2']],
    ['two outdoor parking spaces', ['count 2']],
    ['parking for three', ['count 3']],
  ])('%s', (text, want) => expect(values(text)).toEqual(want));

  it.each([
    'It has a yard of 19 now.',
    '35 m2 in all',
    '120 m² of floor',
    'we leave 19 in the back',
    'a room of 20 x 30 ft',
    'a room 20 ft by 30 ft',
    '18-20 ft from the line',
    'built in 1990, by-law 001-2021',
    'someone else',
  ])('leaves out: %s', (text) => expect(values(text)).toEqual([]));

  it('marks an approximate number', () => {
    expect(findNumbers('It is about 6 m deep and under 9 m high, 1.3 m aside').map((c) => !!c.approximate)).toEqual([true, true, false]);
    expect(findNumbers('The house goes up to 9.6 m, up to 2 cars').map((c) => !!c.approximate)).toEqual([false, true]);
  });

  it('quotes the applicant with the original spelling', () => {
    expect(findNumbers('First. The Rear Yard is 18\'6" deep, and more.')[0]).toMatchObject({ quote: 'The Rear Yard is 18\'6" deep', original: '18\'6"' });
  });
});

describe('what the numbers describe', () => {
  const text =
    'The back yard will be 18\'6" deep, side yards are 4\'2" and 5 ft. The house becomes thirty-one feet six inches high, covers fifty-two percent of the lot and keeps two cars. Forty-five percent of the front yard stays green.';
  const all = read(text, 'rearYardM', 'sideYardM', 'sideYardM', 'heightM', 'lotCoveragePct', 'parkingSpaces', 'frontLandscapePct');

  it('compares feet and words with the by-law', () => {
    const r = runCheck({ documents: [], septic: false, condo: false, measurements: {}, proposal: text }, all);
    expect(r.rules.map((x) => `${x.proposed} ${x.result}`)).toEqual([
      '5.64 m (18\'6") review', '1.27 m (4\'2") pass', '52% fail', '9.6 m (thirty-one feet six inches) fail', '2 spaces pass', '45% fail',
    ]);
  });

  it('never takes the height of a shed for the house, even when the model does', () => {
    expect(read('Behind it stands a garden shed that is 3 m tall.', 'heightM')).toEqual({});
    expect(read('the shed is 3 m tall and the fence is 2 m', 'heightM', 'other')).toEqual({});
    expect(read('The house with a new porch is 8.9 m high.', 'heightM').heightM?.value).toBe(8.9);
  });

  it('leaves two different numbers for one standard to a person', () => {
    expect(read('The rear yard is 7 m. The rear yard is 5 m.', 'rearYardM', 'rearYardM')).toEqual({});
  });

  it.each([
    ['a number that is not in the list', [{ n: 9, is: 'rearYardM' }]],
    ['a wrong kind', [{ n: 1, is: 'lotCoveragePct' }]],
    ['an unknown label', [{ n: 1, is: 'approved' }]],
    ['a value from the model', [{ is: 'rearYardM', value: 7 }]],
    ['a non-list', 'approved'],
    ['nothing', undefined],
  ])('ignores %s', (_name, raw) => expect(assignNumbers(raw, findNumbers('leaves 4.8 m to the rear'))).toEqual({}));

  it('drops a number out of range', () => {
    expect(read('covers 480% of the lot', 'lotCoveragePct')).toEqual({});
  });

  it('gives the model the numbers it has to label', () => {
    expect(readingTask('It leaves 19 ft behind.', findNumbers('It leaves 19 ft behind.'))).toContain('1. "It leaves 19 ft behind" (5.79 m)');
  });
});

describe('byPosition', () => {
  const numbers = findNumbers('The addition is 3.2 m deep. The rear yard is 4.8 m. The house is 8.6 m high.');
  it('turns the number itself into its place in the list', () => {
    expect(byPosition([{ n: 3.2, is: 'other' }, { n: 4.8, is: 'rearYardM' }, { n: 8.6, is: 'heightM' }], numbers)).toEqual([
      { n: 1, is: 'other' }, { n: 2, is: 'rearYardM' }, { n: 3, is: 'heightM' },
    ]);
  });
  it('leaves places alone and does not guess', () => {
    const good = [{ n: 1, is: 'other' }];
    expect(byPosition(good, numbers)).toBe(good);
    const odd = [{ n: 7.7, is: 'rearYardM' }];
    expect(byPosition(odd, numbers)).toBe(odd);
    expect(byPosition('x', numbers)).toEqual([]);
    const twins = findNumbers('The rear yard is 4.8 m. The side yard is 4.8 m.');
    expect(skippedNumbers(byPosition([{ n: 4.8, is: 'rearYardM' }], twins), twins)).toEqual([1, 2]);
  });
});
