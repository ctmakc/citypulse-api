import { whereToCheck } from './bylaw-refs';
import { CONDITION_THEMES, KIND_KEYS, REFUSAL_THEMES, workType } from './case-kinds';
import { addressKey, bySize, countable, countThemes, departurePct, findStandard, score, standardOptions, toStats, wilson, windowRows, type CandidateRow, type Outcome } from './cases.logic';
import { runCheck } from '../permits/permit-check';
import { failedStandards } from './from-check';
import { usable } from './load-cases';

const row = (over: Partial<CandidateRow> = {}): CandidateRow => ({
  id: 'x', city: 'Toronto', body: 'CoA', zone: 'RD', building: 'detached', houses: true, date: '2025-01-01', outcome: 'approved',
  pick: 'random', required: 7.5, proposed: 6, unit: 'm', departure: 20, variance_count: 1, has_reasons: false, has_conditions: false, ...over,
});
const many = (n: number, departure: number, outcome: Outcome) => Array.from({ length: n }, () => ({ departure, outcome }));

describe('departure from the standard', () => {
  it('goes down for a minimum and up for a maximum', () => {
    expect(departurePct(6, 4.8, 'min')).toBe(20);
    expect(departurePct(50, 55, 'max')).toBe(10);
    expect(departurePct(6, 7, 'min')).toBeLessThan(0);
    expect(departurePct(0, 1, 'min')).toBeNull();
  });

  it('the loader drops numbers that are no variance or cannot be right', () => {
    const v = { kind: 'rear_yard', required: 7.5, proposed: 6, unit: 'm', rule: 'min' as const };
    expect(usable(v)?.departure).toBe(20);
    expect(usable({ ...v, proposed: 9 })).toBeNull();
    expect(usable({ ...v, proposed: null })).toBeNull();
    expect(usable({ ...v, kind: 'roof_colour' })).toBeNull();
    expect(usable({ kind: 'height', required: 9.5, proposed: 95, unit: 'm', rule: 'max' })).toBeNull();
  });
});

describe('shares', () => {
  it('marks a small sample and gives an honest interval', () => {
    const s = toStats([...many(6, 20, 'approved'), ...many(2, 20, 'refused')], 'x')!;
    expect(s).toMatchObject({ sample: 8, approved: 6, refused: 2, approvalPct: 75, small: true });
    expect(s.note).toContain('Only 8 decisions');
    expect(s.range[0]).toBeLessThan(45);
    expect(toStats([], 'x')).toBeNull();
    expect(wilson(90, 100)[0]).toBeGreaterThan(80);
  });

  it('never counts appeals or refusals that were added on purpose', () => {
    expect(countable({ pick: 'random', body: 'CoA' })).toBe(true);
    expect(countable({ pick: 'extra', body: 'CoA' })).toBe(false);
    expect(countable({ pick: 'random', body: 'OLT' })).toBe(false);
  });

  it('starts with close sizes and widens only when there are too few', () => {
    const rows = [...many(25, 21, 'approved'), ...many(40, 60, 'refused')];
    expect(windowRows(rows, 20).rows).toHaveLength(25);
    const wide = windowRows([...many(5, 21, 'approved'), ...many(30, 35, 'refused')], 20);
    expect(wide.rows).toHaveLength(35);
    expect(wide.to).toBeGreaterThanOrEqual(35);
  });

  it('gives no percentage for a thin size band', () => {
    const bins = bySize([...many(30, 5, 'approved'), ...many(3, 80, 'refused')]);
    expect(bins).toEqual([
      { from: 0, to: 10, sample: 30, approved: 30, approvalPct: 100 },
      { from: 50, to: null, sample: 3, approved: 0, approvalPct: null },
    ]);
  });
});

describe('ranking', () => {
  const asked = { city: 'Vaughan', zone: 'R3', required: 6, departure: 20 };
  it('puts the same city and zone with the same size first, and a far size last', () => {
    const now = new Date('2026-12-23');
    const home = score(row({ city: 'Vaughan', zone: 'R3', required: 6 }), asked, now);
    const away = score(row(), asked, now);
    const far = score(row({ departure: 80 }), asked, now);
    expect(home).toBeGreaterThan(away);
    expect(away).toBeGreaterThan(far);
  });
  it('prefers a file about this one variance over a file with nine', () => {
    expect(score(row(), asked)).toBeGreaterThan(score(row({ variance_count: 9 }), asked));
  });
});

describe('themes', () => {
  it('counts files, not mentions, and keeps an example with its link', () => {
    const got = countThemes(CONDITION_THEMES, [
      { id: '1', url: 'https://a', texts: ['That a tree permit be obtained.', 'Tree protection fencing.'] },
      { id: '2', url: 'https://b', texts: ['No condition of note.'] },
    ]);
    expect(got.find((t) => t.key === 'trees')).toMatchObject({ count: 1, of: 2, url: 'https://a' });
  });
  it('reads refusal grounds only where they are denied', () => {
    const keys = (t: string) => REFUSAL_THEMES.filter((x) => x.re.test(t)).map((x) => x.key);
    expect(keys('In the opinion of the Committee, the variances are not minor.')).toContain('minor');
    expect(keys('The general intent and purpose of the Zoning By-law is not maintained.')).toContain('zbl');
    expect(keys('The variance is minor in nature.')).toEqual([]);
  });
  it('names the work in the words of the description', () => {
    expect(workType('To construct a rear two-storey addition')?.key).toBe('rear_addition');
    expect(workType('To legalize and maintain the rear deck')?.key).toBe('legalize');
    expect(workType('Change of colour')).toBeNull();
  });
});

describe('question from a stored check', () => {
  const rule = (rule: string, result: string, required: string, proposed: string) => ({ rule, result, required, proposed });
  it('takes only failed standards, by name', () => {
    expect(
      failedStandards({
        ruleset: { label: 'City of Vaughan By-law 001-2021, R3 zone, minor variance' },
        rules: [
          rule('Minimum rear yard', 'fail', 'at least 6 m', '4.8 m (15 ft 9 in)'),
          rule('Maximum lot coverage', 'fail', 'at most 50%', '55%'),
          rule('Front yard landscaping (lot frontage 12 m or more)', 'fail', 'at least 50%', '40%'),
          rule('Maximum height', 'pass', 'at most 9.5 m', '9 m'),
          rule('Minimum interior side yard', 'review', 'at least 1.2 m', 'not stated'),
        ],
      }),
    ).toEqual({
      city: 'Vaughan',
      zone: 'R3',
      variances: [
        { kind: 'rear_yard', required: 6, proposed: 4.8, rule: 'min' },
        { kind: 'lot_coverage', required: 50, proposed: 55, rule: 'max' },
        { kind: 'landscaping', required: 50, proposed: 40, rule: 'min' },
      ],
      notes: [],
    });
  });
  it('takes the zone and every failed standard from a real check of a corner lot in R5', () => {
    const check = (kind: 'minor_variance' | 'new_house') =>
      runCheck({
        kind, documents: [], septic: false, condo: false, proposal: '', lot: { zone: 'R5', house: 'detached', corner: 'yes', exception: 'no' },
        measurements: { rearYardM: 5, frontYardM: 3, exteriorSideYardM: 2.4, lotFrontageM: 6.5, lotAreaM2: 190 },
      });
    for (const kind of ['minor_variance', 'new_house'] as const) {
      const { notes, ...asked } = failedStandards(check(kind));
      expect(notes.map((n) => n.kind)).toEqual(['lot_frontage', 'lot_area']);
      expect(notes[0].text).toContain('older lot');
      expect(notes[0].url).toMatch(/^https:/);
      expect(asked).toEqual({
        city: 'Vaughan',
        zone: 'R5',
        variances: [
          { kind: 'rear_yard', required: 7.5, proposed: 5, rule: 'min' },
          { kind: 'front_yard', required: 4.5, proposed: 3, rule: 'min' },
          { kind: 'exterior_side_yard', required: 4.5, proposed: 2.4, rule: 'min' },
          { kind: 'lot_frontage', required: 7.5, proposed: 6.5, rule: 'min' },
          { kind: 'lot_area', required: 225, proposed: 190, rule: 'min' },
        ],
      });
    }
  });

  it('is empty before the check has run', () => expect(failedStandards(null).variances).toEqual([]));
});

describe('address', () => {
  it('matches one place written in two ways and refuses a block without a number', () => {
    expect(addressKey('57 Randolph Road, Vaughan')).toBe('57 randolph rd');
    expect(addressKey('57 RANDOLPH RD')).toBe('57 randolph rd');
    expect(addressKey('12 Avenue Road')).toBe('12 avenue rd');
    expect(addressKey('Block 2, Plan 58M-288')).toBeNull();
  });
});

describe('findStandard', () => {
  const row = (id: number, required: number, proposed: number, over = {}) => ({ id: `d${id}`, address: `${id} Oak Street`, required, proposed, text: null as string | null, ...over });
  const many = (n: number, required: number, proposed: number, over = {}) => Array.from({ length: n }, (_, i) => row(i + 1 + required * 1000, required, proposed, over));

  it('does not name a number the request already meets', () => {
    // Brampton A18-059: 1.2 m is the usual side yard, but 2.41 m needs a variance, so the standard there is another one.
    expect(findStandard({ kind: 'side_yard', rule: 'min', proposed: 2.41 }, many(50, 1.2, 0.9))).toBeNull();
    expect(findStandard({ kind: 'height', rule: 'max', proposed: 9.05 }, many(50, 10.6, 11.5))).toBeNull();
  });

  it('keeps the width of a parking space apart from its distance to the street', () => {
    const rows = many(30, 6, 2.8, { text: 'parking space 2.8 m from the street line' });
    expect(findStandard({ kind: 'parking', rule: 'min', proposed: 2.78, text: 'a parking space to have a width of 2.78m' }, rows)).toBeNull();
    expect(findStandard({ kind: 'parking', rule: 'min', proposed: 2.7, text: 'parking 2.7m from the street line' }, rows)?.value).toBe(6);
  });

  it('needs nearly all close files to agree', () => {
    expect(findStandard({ kind: 'rear_yard', rule: 'min', proposed: 6 }, [...many(49, 7.5, 6), ...many(1, 7, 6)])).toMatchObject({ value: 7.5, share: 98 });
    expect(findStandard({ kind: 'rear_yard', rule: 'min', proposed: 6 }, [...many(48, 7.5, 6), ...many(2, 7, 6)])).toBeNull();
    expect(findStandard({ kind: 'rear_yard', rule: 'min', proposed: 6 }, many(19, 7.5, 6))).toBeNull();
  });

  it('trusts the street only when every file on it agrees and close files do not say otherwise', () => {
    const asked = { kind: 'side_yard' as const, rule: 'min', proposed: 1, address: '99 Oak St, Kitchener' };
    const street = [row(1, 1.8, 0.3), row(2, 1.8, 0.4), row(3, 1.8, 0.5)];
    expect(findStandard(asked, street)).toMatchObject({ value: 1.8, basis: 'street', files: 3 });
    expect(findStandard(asked, [...street, row(4, 1.2, 0.4)])).toBeNull();
    expect(findStandard({ ...asked, address: '99 Elm St' }, street)).toBeNull();
    // Brampton A13-156: estates on the same long road need 7.5 m, houses that ask for a close number need 1.2 m.
    const elsewhere = Array.from({ length: 6 }, (_, i) => row(100 + i, 1.2, 1, { address: `${i + 1} Elm Street` }));
    expect(findStandard(asked, [...street, ...elsewhere])).toBeNull();
  });
});

describe('standardOptions', () => {
  const rows = (n: number, required: number, proposed: number, year = 2020) =>
    Array.from({ length: n }, (_, i) => ({ id: `${required}-${i}`, address: `${i + 1} Oak Street`, required, proposed, text: null, fileNo: `A${required}-${i}`, url: `https://x/${required}-${i}`, year }));
  const asked = { kind: 'side_yard' as const, rule: 'min', proposed: 0.9 };

  it('lists up to three numbers with the share of files, most frequent first', () => {
    const o = standardOptions(asked, [...rows(60, 1.2, 0.9), ...rows(30, 1.8, 0.9, 2024), ...rows(10, 3, 0.9)]);
    expect(o.map((x) => [x.value, x.files, x.of, x.share])).toEqual([[1.2, 60, 100, 60], [1.8, 30, 100, 30], [3, 10, 100, 10]]);
    expect(o[1]).toMatchObject({ lastYear: 2024, example: { fileNo: 'A1.8-0' } });
  });
  it('leaves out numbers from one or two files and numbers the request already meets', () => {
    expect(standardOptions(asked, [...rows(60, 1.2, 0.9), ...rows(2, 4, 0.9), ...rows(50, 0.6, 0.3)]).map((x) => x.value)).toEqual([1.2]);
  });
  it('takes the year from the file number when the city gives no date', () => {
    const undated = ['A09-001', 'A18-059', 'A14-046'].map((fileNo) => ({ id: fileNo, address: null, required: 1.2, proposed: 0.9, text: null, fileNo, url: `https://x/${fileNo}`, year: null }));
    expect(standardOptions(asked, undated)[0]).toMatchObject({ lastYear: 2018, example: { fileNo: 'A18-059' } });
  });
  it('is empty when no file speaks about the request', () => expect(standardOptions(asked, [])).toEqual([]));
});

describe('whereToCheck', () => {
  it('names the section that states the number, or the place to look', () => {
    expect(whereToCheck('Kitchener', { kind: 'rear_yard', unit: 'm', part: '', value: 7.5 })).toMatchObject({ clause: 'Table 7-2', statesNumber: true });
    expect(whereToCheck('Kitchener', { kind: 'rear_yard', unit: 'm', part: '', value: 7 })).toMatchObject({ clause: 'Section 7', statesNumber: false });
    expect(whereToCheck('Vaughan', { kind: 'rear_yard', unit: 'm', part: '', value: 7.5 })).toBeNull();
  });
  it('has a place to look for every kind in both cities, on the pages of the city', () => {
    for (const [city, host] of [['Kitchener', /^https:\/\/(app2|www)\.kitchener\.ca\//], ['Brampton', /^https:\/\/www\.brampton\.ca\//]] as const) {
      for (const kind of KIND_KEYS.filter((k) => k !== 'other')) expect(whereToCheck(city, { kind, unit: 'm', part: '', value: 0.123 })?.url).toMatch(host);
    }
  });
});
