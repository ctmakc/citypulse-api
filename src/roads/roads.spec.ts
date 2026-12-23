import { deflateRawSync } from 'node:zlib';
import { fits, metres, nearest, parseCorner, streetKey } from './corner';
import { toPairs, toReport, toTraffic } from './roads.loader';
import { splitStreet } from '../bylaw/address';
import { firstEntry } from './zip';

describe('corner', () => {
  it('reads two streets in the order they were named', () => {
    for (const q of [
      'Don Mills Rd and Overlea Blvd',
      'corner of Don Mills Rd & Overlea Blvd, Toronto',
      'Don Mills Rd / Overlea Blvd',
      'Don Mills Rd at Overlea Blvd Toronto, ON, M3C 1V2',
      'Don Mills Rd, Overlea Blvd',
    ])
      expect(parseCorner(q)).toEqual(['Don Mills Rd', 'Overlea Blvd']);
    expect(parseCorner('Strachan Ave at Bandstand Lane')).toEqual([
      'Strachan Ave',
      'Bandstand Lane',
    ]);
  });
  it('does not take an address or one street for a corner', () => {
    for (const q of [
      '500 Dawes Rd',
      'Dawes Rd',
      '500 Dawes Rd, Toronto',
      '500 Dawes Rd and Main St',
      '& &',
      'a and b and c',
    ])
      expect(parseCorner(q)).toBeNull();
  });
  it('treats spellings of one street as one street', () => {
    expect(streetKey('Lakeshore Boulevard West')).toBe(
      streetKey('Lake Shore Blvd W'),
    );
    expect(streetKey('Saint Clair Avenue')).toBe(streetKey('St Clair Ave E'));
    expect(streetKey('Avenue Rd')).toBe('AVENUE');
    expect(fits(splitStreet('Eglinton'), 'Eglinton Ave W')).toBe(true);
    expect(fits(splitStreet('Eglinton Ave E'), 'Eglinton Ave W')).toBe(false);
  });
  it('measures metres', () => {
    expect(
      Math.round(metres([43.7099964, -79.3343949], [43.709305, -79.3340895])),
    ).toBe(81);
    expect(
      nearest(
        [
          [43.7, -79.4],
          [43.8, -79.4],
        ],
        [[43.8, -79.4]],
      ),
    ).toBe(0);
  });
});

describe('files', () => {
  const row = {
    'Creation Date': '2026-03-15 17:53:10.0000000',
    Status: 'Completed',
    'First 3 Chars of Postal Code': 'Intersection',
    'Intersection Street 1': 'The Donway  E',
    'Intersection Street 2': 'Overlea Blvd',
    'Service Request Type': 'Road Pothole / Road Damage',
  };
  it('keeps pothole reports only', () => {
    expect(toReport(row)).toEqual({
      at: '2026-03-15T17:53',
      type: 'Road Pothole / Road Damage',
      status: 'Completed',
      corner: ['The Donway E', 'Overlea Blvd'],
    });
    expect(
      toReport({ ...row, 'Service Request Type': 'Road - Sinking' }),
    ).toBeNull();
    expect(
      toReport({ ...row, 'Intersection Street 2': '' })?.corner,
    ).toBeNull();
  });
  it('makes a corner of every pair of streets', () => {
    expect(
      toPairs({
        INTERSECTION_DESC: 'Don Mills Rd / Overlea Blvd / Gateway Blvd',
        geometry:
          '{"coordinates": [[-79.3343949847785, 43.7099964553998]], "type": "MultiPoint"}',
      }),
    ).toEqual({
      pairs: [
        ['Don Mills Rd', 'Overlea Blvd'],
        ['Don Mills Rd', 'Gateway Blvd'],
        ['Overlea Blvd', 'Gateway Blvd'],
      ],
      point: [43.7099964553998, -79.3343949847785],
    });
  });
  it('skips a count without a number', () => {
    const t = {
      location_name: 'Don Mills Rd: Overlea Blvd - Gateway Blvd',
      avg_daily_vol: '18357.4',
      latitude: '43.7',
      longitude: '-79.3',
      latest_count_date_start: '2010-03-09',
    };
    expect(toTraffic(t)).toMatchObject({
      key: 'DONMILLS',
      per_day: 18357,
      counted: '2010-03-09',
    });
    expect(toTraffic({ ...t, avg_daily_vol: '' })).toBeNull();
  });
  it('unpacks the first file of a zip', async () => {
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(8, 8);
    head.writeUInt16LE(5, 26);
    const zip = Buffer.concat([
      head,
      Buffer.from('a.csv'),
      deflateRawSync(Buffer.from('x,y\n1,2\n')),
      Buffer.from('PK tail'),
    ]);
    let out = '';
    for await (const c of firstEntry(zip)) out += String(c);
    expect(out).toBe('x,y\n1,2\n');
    expect(() => firstEntry(Buffer.from('<html>'.repeat(9)))).toThrow('zip');
  });
});
