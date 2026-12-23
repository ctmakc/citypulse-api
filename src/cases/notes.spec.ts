import { departurePct } from './cases.logic';
import type { Kind } from './case-kinds';
import { lawNotes, NOTE_CLAUSES } from './notes';

const LAW = NOTE_CLAUSES.map((id) => ({ id, doc: '', clause: '', title: null, edition: null, url: `https://law/${id}`, text: id.startsWith('oreg-545') ? 'the prescribed percentage is 90 per cent.' : 'x' }));
const ask = (kind: Kind, required: number, proposed: number, rule: 'min' | 'max' = 'min') => ({ kind, required, proposed, departure: departurePct(required, proposed, rule)! });

describe('law notes', () => {
  it('a side yard under 1.2 m brings the fire rules of the Building Code', () => {
    expect(lawNotes([ask('side_yard', 1.5, 1.2)], undefined, LAW)).toEqual([]);
    expect(lawNotes([ask('side_yard', 1.5, 0.9)], undefined, LAW).map((n) => n.clause)).toEqual([expect.stringContaining('9.10.15.4')]);
    expect(lawNotes([ask('side_yard', 1.2, 0.5)], undefined, LAW)[0].text).toContain('noncombustible');
  });
  it('an additional unit changes coverage up to 45% and floor area, not more', () => {
    const work = 'Garden suite in the rear yard';
    expect(lawNotes([ask('lot_coverage', 35, 44, 'max')], work, LAW)[0].clause).toBe('O. Reg. 299/19 s. 5(1)');
    expect(lawNotes([ask('lot_coverage', 35, 46, 'max')], work, LAW)).toEqual([]);
    expect(lawNotes([ask('lot_coverage', 35, 44, 'max')], 'New deck', LAW)).toEqual([]);
  });
  it('says nothing when the clause is not in the base', () => {
    expect(lawNotes([ask('rear_yard', 6, 5.5), ask('side_yard', 1.5, 0.9)], undefined, [])).toEqual([]);
  });
});
