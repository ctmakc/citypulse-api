import { KINDS, SETBACKS, type Kind } from './case-kinds';

export interface LawClause {
  id: string;
  doc: string;
  clause: string;
  title: string | null;
  text: string;
  edition: string | null;
  url: string;
}
export interface Note {
  kind: Kind;
  text: string;
  clause: string;
  url: string;
}
export interface AskedNumber {
  kind: Kind;
  required: number;
  proposed: number;
  departure: number;
}

/** Clauses the notes below rest on. A note is made only when its clause is in the base. */
export const NOTE_CLAUSES = ['planning-act:34(1.4)', 'oreg-545-06:1.1', 'obc:B-9.10.15.4', 'obc:B-9.10.15.5', 'oreg-299-19:5(1)', 'planning-act:35.1(1.1)'];

const EXTRA_UNIT = /\b(additional (residential|dwelling) units?|secondary suite|second (dwelling )?unit|basement apartment|garden suite|laneway (suite|house)|coach house)\b/i;

/** Points of Ontario law that change what a clerk checks first. Plain rules over numbers, no model. */
export function lawNotes(asked: AskedNumber[], work: string | undefined, clauses: LawClause[]): Note[] {
  const law = new Map(clauses.map((c) => [c.id, c]));
  const notes: Note[] = [];
  const past = asked.filter((v) => v.departure > 0);

  // Ontario deems a minimum setback to be a set share of the by-law figure on most serviced residential lots.
  const act = law.get('planning-act:34(1.4)');
  const percent = Number(law.get('oreg-545-06:1.1')?.text.match(/(\d+) per cent/)?.[1]);
  if (act && percent > 50 && percent < 100) {
    for (const v of past.filter((x) => SETBACKS.includes(x.kind))) {
      const floor = Math.round(v.required * percent) / 100;
      if (v.proposed < floor) continue;
      notes.push({
        kind: v.kind,
        text:
          `${KINDS[v.kind]} of ${v.proposed} m may need no variance. The Planning Act sets the minimum setback at ${percent}% of the by-law figure, here ${floor} m. ` +
          'It does not apply in the Greenbelt, on lots without municipal water and sewer, or on land within 300 m of a railway or 120 m of a wetland, inland lake, the Great Lakes shoreline or a stream valley. Check the lot first.',
        clause: 'Planning Act s. 34(1.4) and (1.5), O. Reg. 545/06 s. 1.1, O. Reg. 254/23',
        url: act.url,
      });
    }
  }

  const wall = law.get('obc:B-9.10.15.5');
  if (wall && law.has('obc:B-9.10.15.4')) {
    for (const v of past.filter((x) => (x.kind === 'side_yard' || x.kind === 'rear_yard') && x.proposed < 1.2)) {
      notes.push({
        kind: v.kind,
        text:
          `At ${v.proposed} m from the lot line the wall also falls under fire rules: closer than 1.2 m a house wall may have no ordinary windows and needs a 45-minute fire rating` +
          `${v.proposed < 0.6 ? ', and closer than 0.6 m noncombustible cladding as well' : ''}. A variance does not lift the Building Code.`,
        clause: 'Ontario Building Code, Division B, 9.10.15.4 and 9.10.15.5',
        url: wall.url,
      });
    }
  }

  if (work && EXTRA_UNIT.test(work)) {
    const parcel = law.get('oreg-299-19:5(1)');
    for (const v of parcel ? past.filter((x) => (x.kind === 'lot_coverage' && x.proposed <= 45) || x.kind === 'floor_area') : []) {
      notes.push({
        kind: v.kind,
        text:
          v.kind === 'lot_coverage'
            ? `With an additional residential unit on a serviced urban lot, Ontario allows buildings to cover up to 45% of the lot. ${v.proposed}% may need no variance.`
            : 'With an additional residential unit on a serviced urban lot, Ontario sets no limit on the floor space index. A floor area variance may not be needed.',
        clause: 'O. Reg. 299/19 s. 5(1)',
        url: parcel!.url,
      });
    }
    const parking = law.get('planning-act:35.1(1.1)');
    if (parking && past.some((x) => x.kind === 'parking')) {
      notes.push({
        kind: 'parking',
        text: 'A by-law may not require more than one parking space for each additional residential unit.',
        clause: 'Planning Act s. 35.1(1.1)',
        url: parking.url,
      });
    }
  }
  return notes;
}
