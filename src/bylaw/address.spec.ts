import { parseAddress, parseHouse } from './address';
import { fileDate, toAddress, toDefect, toRecord } from './bylaw.loader';

const a = (s: string) => {
  const p = parseAddress(s);
  return p && [p.house, p.houseTo, p.suffix, p.street, p.type, p.dir];
};

describe('parseAddress', () => {
  it.each([
    ['500 Dawes Rd', [500, null, '', 'DAWES', 'RD', null]],
    [
      '500 dawes road, Toronto, ON M4B 2G1',
      [500, null, '', 'DAWES', 'RD', null],
    ],
    ['Unit 5, 500 Dawes Road', [500, null, '', 'DAWES', 'RD', null]],
    ['500 Dawes Rd Apt 1205', [500, null, '', 'DAWES', 'RD', null]],
    ['1205-500 Dawes Rd', [500, null, '', 'DAWES', 'RD', null]],
    ['25-45 Trudelle Street', [25, 45, '', 'TRUDELLE', 'ST', null]],
    ['821A Bloor St. West', [821, null, 'A', 'BLOOR', 'ST', 'W']],
    ['340 A Gladstone Ave', [340, null, 'A', 'GLADSTONE', 'AVE', null]],
    ['660 1/2 Bloor St W', [660, null, '1/2', 'BLOOR', 'ST', 'W']],
    ["1500 O'Connor Drive", [1500, null, '', 'OCONNOR', 'DR', null]],
    ['1 The Esplanade', [1, null, '', 'THE ESPLANADE', null, null]],
    ['12 St Clair Ave East', [12, null, '', 'ST CLAIR', 'AVE', 'E']],
    ['55 Avenue Road', [55, null, '', 'AVENUE', 'RD', null]],
    ['100 Queen', [100, null, '', 'QUEEN', null, null]],
    ['88 Park Lawn Rd Etobicoke', [88, null, '', 'PARK LAWN', 'RD', null]],
  ])('%s', (text, want) => expect(a(text)).toEqual(want));

  it.each(['', 'Dawes Road', '500', 'Toronto', "'; DROP TABLE x"])(
    'refuses %j',
    (t) => expect(parseAddress(t)).toBeNull(),
  );
});

describe('the city file', () => {
  it('reads house numbers', () => {
    expect(parseHouse('2398 A')).toEqual({
      houseFrom: 2398,
      houseTo: 2398,
      suffix: 'A',
    });
    expect(parseHouse('21-23')).toEqual({
      houseFrom: 21,
      houseTo: 23,
      suffix: '',
    });
    expect(parseHouse('WARD')).toBeNull();
  });

  it('tells a request from an order', () => {
    const row = {
      INVESTIGATION_ID: '1',
      'INVESTIGATION#': '26 247375 PRS 00 IV',
      INVESTIGATION_TYPE: 'Order Issued Property Standards',
      IN_DATE: 'Aug 26, 2026',
      CURRENT_STATUS: 'Order Issued',
    };
    expect(toRecord(row)).toMatchObject({
      kind: 'order',
      opened: '2026-08-26',
      closed: false,
    });
    expect(
      toRecord({
        ...row,
        'INVESTIGATION#': '26 208658 WST 00 IR',
        CURRENT_STATUS: 'Closed - Dormant',
      }),
    ).toMatchObject({ kind: 'request', closed: true });
    expect(fileDate('N/A')).toBeNull();
  });

  it('keeps a street name the same way a visitor types it', () => {
    const row = toAddress({
      INVESTIGATION_ID: '7',
      ASSESSED_OR_MAILING_ADDRESS: "1500 O'CONNOR DR",
      PROPHOUSE: '1500',
      PROPSTREET: "O'CONNOR",
      PROPSTREETTYPE: 'DR',
      PROPSTREETDIRECTION: '',
    });
    expect(row?.street).toBe(parseAddress("1500 O'Connor Dr")?.street);
    expect(
      toAddress({
        INVESTIGATION_ID: '7',
        PROPHOUSE: '',
        PROPSTREET: 'WARD 01 LOCATION',
      }),
    ).toBeNull();
    expect(
      toDefect({
        INVESTIGATION_ID: '7',
        TEXT: ' a  b ',
        STATUS: 'Substantially Complete',
      }),
    ).toEqual({ record_id: '7', text: 'a b', open: false });
  });
});
