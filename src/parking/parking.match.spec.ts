import { match, parsePlace, searchWord, type Row } from './parking.match';

const row = (place: string, n = 1): Row => ({
  place,
  offence: 'X',
  year: 2025,
  n,
  last: null,
});
const ask = (q: string, rows: Row[]) => {
  const a = parsePlace(q);
  return a && match(a, rows);
};

describe('parsePlace', () => {
  it.each([
    [
      '100 City Centre Drive, Mississauga, ON L5B 2C9',
      [100, 'CITY CENTRE', 'DR', null],
    ],
    ['100 City Centre Dr Mississauga ON', [100, 'CITY CENTRE', 'DR', null]],
    ['3359 Mississauga Rd', [3359, 'MISSISSAUGA', 'RD', null]],
    ['3359 Mississauga', [3359, 'MISSISSAUGA', null, null]],
    ['3359 Mississauga Rd N L5L 1C6', [3359, 'MISSISSAUGA', 'RD', 'N']],
    ['3500 Confederation Parkway', [3500, 'CONFEDERATION', 'PKWY', null]],
    ['3500 CONFEDERATION PKY', [3500, 'CONFEDERATION', 'PKWY', null]],
    ['4065 Brickstone Mews', [4065, 'BRICKSTONE', 'MEWS', null]],
  ])('%s', (q, want) => {
    const p = parsePlace(q)!;
    expect([p.house, p.street, p.type, p.dir]).toEqual(want);
  });
  it('needs a number and a street', () => {
    expect(parsePlace('Square One')).toBeNull();
    expect(parsePlace('100')).toBeNull();
  });
});

describe('searchWord', () => {
  const w = (q: string) => searchWord(q, parsePlace(q)!);
  it('takes the longest word and survives an apostrophe', () => {
    expect(w('90 Burnhamthorpe Rd W')).toBe('BURNHAMTHORPE');
    expect(w("1039 O'Keefe Crt")).toBe('KEEFE');
    expect(w("5 X' OR '1'='1")).toMatch(/^[A-Z0-9]*$/);
  });
});

describe('match', () => {
  it('does not take 1000 for 100, or another street', () => {
    const m = ask('100 City Centre Dr', [
      row('100 CITY CENTRE DR', 5),
      row('1000 CITY CENTRE DR', 9),
      row('100 CITY VIEW DR', 9),
    ])!;
    expect(m.rows.map((r) => r.n)).toEqual([5]);
  });
  it('joins a line with and without the only direction', () => {
    const rows = [
      row('3359 MISSISSAUGA RD', 8),
      row('3359 MISSISSAUGA RD N', 2),
    ];
    expect(ask('3359 Mississauga Rd', rows)!.rows).toHaveLength(2);
    expect(ask('3359 Mississauga Rd N', rows)!.rows).toHaveLength(2);
  });
  it('asks when East and West both exist, and offers only what can be picked', () => {
    const rows = [
      row('90 DUNDAS ST E', 3),
      row('90 DUNDAS STREET WEST', 1),
      row('90 DUNDAS ST W', 4),
      row('90 DUNDAS ST', 1),
    ];
    expect(ask('90 Dundas St', rows)).toEqual({
      rows: [],
      choices: [
        { address: '90 DUNDAS ST W', notices: 5 },
        { address: '90 DUNDAS ST E', notices: 3 },
      ],
    });
    expect(ask('90 Dundas St E', rows)!.rows.map((r) => r.n)).toEqual([3]);
    expect(ask('90 Dundas St W', rows)!.rows).toHaveLength(2);
  });
  it('is not stopped by one misspelled direction', () => {
    const m = ask('3359 Mississauga Rd', [
      row('3359 MISSISSAUGA RD', 90),
      row('3359 MISSISSAUGA RD N', 20),
      row('3359 MISSISSAUGA RD S'),
    ])!;
    expect(m.rows.map((r) => r.n)).toEqual([90]);
    expect(m.choices.map((c) => c.address)).toEqual([
      '3359 MISSISSAUGA RD N',
      '3359 MISSISSAUGA RD S',
    ]);
  });
  it('does not pass West off as East', () => {
    expect(ask('90 Dundas St E', [row('90 DUNDAS ST W', 4)])).toEqual({
      rows: [],
      choices: [{ address: '90 DUNDAS ST W', notices: 4 }],
    });
  });
  it('asks when the type is left out and two fit', () => {
    expect(
      ask('10 Elm', [row('10 ELM DR'), row('10 ELM CRT')])!.choices,
    ).toHaveLength(2);
  });
});
