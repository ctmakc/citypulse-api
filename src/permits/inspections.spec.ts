import { BUILDING_KINDS, KIND_NAME } from './building';
import { STAGES, daysToChoose, isBusinessDay, outcomeOf, stagesFor } from './inspections';
import { letter } from './letters';

const ids = (kind: string, answers = {}) => stagesFor(kind, answers).map((s) => s.id);

describe('inspections', () => {
  it('has stages for every building permit and none for a variance', () => {
    for (const k of BUILDING_KINDS) expect([KIND_NAME[k], stagesFor(k, {}).at(-1)?.id]).toEqual([KIND_NAME[k], 'final']);
    expect(ids('minor_variance')).toEqual([]);
    for (const k of BUILDING_KINDS) { const list = STAGES.filter((s) => s.kinds.includes(k)).map((s) => s.id); expect(new Set(list).size).toBe(list.length); }
  });

  it('follows the answers', () => {
    expect(ids('new_house', { septic: 'no' })).not.toContain('septic_bed');
    expect(ids('new_house', { septic: 'yes' })).toContain('septic_bed');
    expect(ids('new_house')).toContain('plumbing');
    expect(ids('addition', { plumbing: 'no', septic: 'no' })).toEqual(['services', 'footing', 'foundation', 'framing', 'insulation', 'occupancy', 'final']);
    const unsure = stagesFor('addition', { plumbing: 'unsure' }).find((s) => s.id === 'plumbing');
    expect(unsure?.sure).toBe(false);
  });

  it('gives the City 2 business days, 5 for a septic system', () => {
    const days = (id: string) => STAGES.find((s) => s.id === id)?.days;
    expect([days('footing'), days('septic_base'), days('final')]).toEqual([2, 5, null]);
  });

  it('offers business days only: Christmas and Boxing Day are skipped', () => {
    expect(daysToChoose(2, new Date('2026-12-23T17:00:00Z'))).toEqual(['2026-12-24', '2026-12-28']);
    expect(daysToChoose(null, new Date('2027-01-04T17:00:00Z'))).toHaveLength(5);
    expect(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-02-30', 'soon'].map(isBusinessDay)).toEqual([true, false, false, false, false, false]);
  });

  it('fails on one line and needs something to pass', () => {
    expect(outcomeOf(['yes', 'no', 'na'])).toBe('FAILED');
    expect(outcomeOf(['yes', 'na'])).toBe('PASSED');
    expect(outcomeOf(['na', 'na'])).toBeNull();
  });

  it('writes what failed into the letter', () => {
    const l = letter('INSPECTION_FAILED', { reference: 'BP-1', address: '1 Test St', createdAt: new Date(), kind: 'deck' }, 'Test City', { note: 'Add two posts.', inspection: { name: 'Final', day: '2026-12-24', slot: 'morning', inspector: 'A. Inspector', items: ['Handrails are in'] } });
    expect(l.body).toContain('December 24, 2026');
    expect(l.body).toContain('- Handrails are in');
    expect(l.body).toContain('Add two posts.');
    expect(l.body).not.toContain('undefined');
  });
});
