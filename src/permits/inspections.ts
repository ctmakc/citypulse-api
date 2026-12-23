import { addBusinessDays, conditionsFrom, isBuilding, type Answers, type BuildingKind } from './building';

/**
 * Inspections of a building permit for a house. Which stages there are, and how soon the City has to come,
 * is from the Building Code (O. Reg. 163/24), By-law 168-2024 and the inspection pages of the City of Vaughan,
 * read on 22 December 2026. The checklists are in our own words.
 */
export interface Stage {
  id: string; name: string; kinds: BuildingKind[]; items: string[]; clause: string; sourceUrl: string;
  /** Business days the City has after the request. Null: no such time was found. */
  days: number | null; daysClause: string | null;
  /** Follows from an answer in the application. */
  when?: 'septic' | 'new_plumbing';
  /** No answer tells whether the work has it. */
  ifAny?: true;
}

const PAGE = 'https://www.vaughan.ca/residential/building-and-construction/building-inspections/residential';
const HOUSES = `${PAGE}/houses-additions-and-accessory-structures`;
const SEWAGE = `${PAGE}/onsite-sewage-systems`;
const SUITES = 'https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf';
const CODE = 'https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0';
const c = (part: string) => `Building Code, Div. C, 1.3.5.1.(2)${part}`;
const TWO = { days: 2, daysClause: 'Building Code, Div. C, 1.3.5.3.(1)' };
const FIVE = { days: 5, daysClause: 'Building Code, Div. C, 1.3.5.3.(2)' };
const OPEN = { days: null, daysClause: null };
const HOUSE: BuildingKind[] = ['new_house', 'addition'];

export const STAGES: Stage[] = [
  { id: 'services', name: 'Water and sewer lines outside', kinds: HOUSE, ifAny: true, items: ['The water line and both sewers can be seen, nothing is covered', 'The storm and sanitary pipes have the right colours'], clause: c('(i), (n)'), sourceUrl: HOUSES, ...TWO },
  { id: 'footing', name: 'Excavation and footings', kinds: HOUSE, items: ['The digging is finished', 'The footing forms stand in place', 'The ground in the forms is firm: no frost, water or mud'], clause: c('(a)'), sourceUrl: HOUSES, ...TWO },
  { id: 'foundation', name: 'Foundation before backfill', kinds: HOUSE, items: ['The walls are damp-proofed', 'The drainage layer is on', 'The drain at the footing is covered with clear stone'], clause: c('(b)'), sourceUrl: HOUSES, ...TWO },
  { id: 'drains', name: 'Drains under the floor', kinds: HOUSE, when: 'new_plumbing', items: ['The pipes under the slab can be seen, nothing is covered'], clause: c('(i)'), sourceUrl: HOUSES, ...TWO },
  { id: 'plumbing', name: 'Plumbing in the walls', kinds: HOUSE, when: 'new_plumbing', items: ['Drains, vents and water pipes can be seen', 'The pipes held pressure in front of the inspector'], clause: c('(i)'), sourceUrl: HOUSES, ...TWO },
  { id: 'framing', name: 'Framing and ducts', kinds: HOUSE, items: ['The frame is finished and closed to the weather', 'Pipes, wires and ducts are in', 'Fire blocks are in at every floor'], clause: c('(c)'), sourceUrl: HOUSES, ...TWO },
  { id: 'insulation', name: 'Insulation and vapour barrier', kinds: HOUSE, items: ['The insulation is complete', 'The air and vapour barriers have no gaps', 'Openings between fire compartments are sealed where needed'], clause: c('(e), (f)'), sourceUrl: HOUSES, ...TWO },
  { id: 'septic_base', name: 'Septic system before the work', kinds: HOUSE, when: 'septic', items: ['The place, the size and the distances match the plan', 'The soil is as described', 'The installer has a licence'], clause: c('(l)'), sourceUrl: SEWAGE, ...FIVE },
  { id: 'septic_bed', name: 'Septic tanks and bed before backfill', kinds: HOUSE, when: 'septic', items: ['The tanks and the bed have the size on the plan', 'The backfill material is right'], clause: c('(m)'), sourceUrl: SEWAGE, ...FIVE },
  { id: 'occupancy', name: 'Inside, before moving in', kinds: HOUSE, items: ['What the Code asks for before people move in is done', 'The wall to an attached garage is sealed against gas', 'The water meter is in'], clause: c('(o)'), sourceUrl: HOUSES, ...TWO },
  { id: 'final', name: 'Final, outside', kinds: HOUSE, items: ['All the work is finished', 'The ground slopes away from the house as planned'], clause: 'Building Code Act, 1992, s. 11', sourceUrl: HOUSES, ...OPEN },

  { id: 'footing', name: 'Holes and footings', kinds: ['deck'], items: ['The holes are finished', 'The forms stand on undisturbed ground', 'The ground in the forms is firm: no frost, water or mud'], clause: c('(a)'), sourceUrl: `${PAGE}/decks`, ...TWO },
  { id: 'framing', name: 'Concrete deck before pouring', kinds: ['deck'], ifAny: true, items: ['The forms are ready', 'The reinforcing steel is in place'], clause: c('(c)'), sourceUrl: `${PAGE}/decks`, ...TWO },
  { id: 'final', name: 'Final', kinds: ['deck'], items: ['The structure is finished', 'Stairs, guards and handrails are in', 'The ground around the deck is levelled'], clause: 'Building Code Act, 1992, s. 11', sourceUrl: `${PAGE}/decks`, ...OPEN },

  { id: 'footing', name: 'Excavation and footings', kinds: ['secondary_unit'], ifAny: true, items: ['Nothing is poured yet, the forms can be seen'], clause: c('(a)'), sourceUrl: SUITES, ...TWO },
  { id: 'foundation', name: 'Foundation before backfill', kinds: ['secondary_unit'], ifAny: true, items: ['The foundation wall can be seen, nothing is filled in'], clause: c('(b)'), sourceUrl: SUITES, ...TWO },
  { id: 'drains', name: 'Drains under the floor', kinds: ['secondary_unit'], when: 'new_plumbing', items: ['The pipes under the slab can be seen, nothing is covered'], clause: c('(i)'), sourceUrl: SUITES, ...TWO },
  { id: 'plumbing', name: 'Plumbing in the walls', kinds: ['secondary_unit'], when: 'new_plumbing', items: ['Drains, vents and water pipes can be seen'], clause: c('(i)'), sourceUrl: SUITES, ...TWO },
  { id: 'framing', name: 'Framing and ducts', kinds: ['secondary_unit'], items: ['The frame and the ducts can be seen, no insulation yet'], clause: c('(c)'), sourceUrl: SUITES, ...TWO },
  { id: 'fire', name: 'Fire separation between the units', kinds: ['secondary_unit'], items: ['The walls, ceilings and doors between the units are fire-rated and complete', 'Alarms or sprinklers, if there are any, are in'], clause: c('(g)'), sourceUrl: CODE, ...TWO },
  { id: 'insulation', name: 'Insulation and vapour barrier', kinds: ['secondary_unit'], items: ['The framing has passed', 'The insulation can be seen, the walls are open'], clause: c('(e), (f)'), sourceUrl: SUITES, ...TWO },
  { id: 'occupancy', name: 'Inside, before moving in', kinds: ['secondary_unit'], items: ['The kitchen and the bathrooms are finished', 'Smoke and carbon monoxide alarms work', 'Handrails and lights are in'], clause: c('(o)'), sourceUrl: SUITES, ...TWO },
  { id: 'final', name: 'Final, outside', kinds: ['secondary_unit'], items: ['The work outside is finished'], clause: 'Building Code Act, 1992, s. 11', sourceUrl: SUITES, ...OPEN },

  { id: 'final', name: 'Final, after the demolition', kinds: ['demolition'], items: ['The building is down'], clause: 'No clause in the Code; a practice of the City of Kingston', sourceUrl: 'https://www.cityofkingston.ca/media/neamav3s/demolition-permit-guide.pdf', ...OPEN },
];
export const stageOf = (kind: string, id: string): Stage | undefined => STAGES.find((s) => s.id === id && (s.kinds as string[]).includes(kind));

/** The stages of one permit. `sure` is false when the answers do not tell whether the work has the stage. */
export function stagesFor(kind: string, answers: Answers): (Stage & { sure: boolean })[] {
  if (!isBuilding(kind)) return [];
  const facts = conditionsFrom(kind, answers);
  return STAGES.filter((s) => s.kinds.includes(kind)).flatMap((s) => {
    // Nobody asks about plumbing for a new house: it always has some.
    const need = !s.when || (s.when === 'new_plumbing' && kind === 'new_house') ? true : facts[s.when];
    return need === false ? [] : [{ ...s, sure: need === true && !s.ifAny }];
  });
}

/** Business days the applicant can choose from: tomorrow or later, inside the time the City has. */
export function daysToChoose(days: number | null, now = new Date()): string[] {
  return Array.from({ length: days ?? 5 }, (_, i) => addBusinessDays(now, i + 1));
}
/** A real date that is not a weekend or a holiday. */
export function isBusinessDay(day: string): boolean {
  const noon = new Date(`${day}T17:00:00Z`);
  if (Number.isNaN(noon.getTime()) || noon.toISOString().slice(0, 10) !== day) return false;
  return addBusinessDays(new Date(noon.getTime() - 86_400_000), 1) === day;
}

export const SLOTS = ['morning', 'afternoon'] as const;
export type Slot = (typeof SLOTS)[number];
export const MARKS = ['yes', 'no', 'na'] as const;
export type Mark = (typeof MARKS)[number];
export interface Item { text: string; mark: Mark | null }

/** One "no" fails the inspection. Something has to be looked at to pass. */
export const outcomeOf = (marks: Mark[]): 'PASSED' | 'FAILED' | null =>
  marks.includes('no') ? 'FAILED' : marks.includes('yes') ? 'PASSED' : null;

/** Who a clerk can ask for an opinion before the decision. */
export const DEPARTMENTS = ['Engineering', 'Transportation', 'Urban forestry', 'Heritage', 'Fire service', 'Building standards', 'Conservation authority'] as const;
export const OPINIONS = ['NO_OBJECTION', 'CONDITIONS', 'OBJECTION'] as const;
export type Opinion = (typeof OPINIONS)[number];
