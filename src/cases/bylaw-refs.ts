import type { Kind } from './case-kinds';

/**
 * Where a clerk checks a number: the by-law, the section and a link to the city's own page. No by-law text is kept here.
 * `states` lists the numbers the section is known to name (city pages, checked December 23, 2026).
 * For any other number the section is only the place to look, and the answer says so.
 */
export interface BylawRef {
  bylaw: string;
  clause: string;
  url: string;
  kinds: Kind[];
  unit?: string;
  /** Which part of the kind the section is about, see PARTS. Empty: any part. */
  part?: string;
  states: number[];
}

const K19 = 'https://app2.kitchener.ca/appdocs/Zonebylaw2019/PublishedCurrentText';
const K85 = 'https://app2.kitchener.ca/appdocs/Zonebylaw/PublishedCurrentText/Sections';
const B04 = 'https://www.brampton.ca/EN/Business/planning-development/zoning/COB%20Zoning/TYPE';
const YARDS: Kind[] = ['rear_yard', 'side_yard', 'exterior_side_yard', 'front_yard'];

const KITCHENER: BylawRef[] = [
  { bylaw: '2019-051', clause: 'Section 4.1 d)', url: `${K19}/SECTION%204%20-%20General%20Regulations/Section%204.pdf`, kinds: ['accessory_structure'], unit: 'm', states: [3, 5.5] },
  { bylaw: '2019-051', clause: 'Section 4.14', url: `${K19}/SECTION%204%20-%20General%20Regulations/Section%204.pdf`, kinds: ['rear_yard'], part: 'deck', states: [4] },
  { bylaw: '2019-051', clause: 'Section 5.4 f)', url: `${K19}/section%205%20-%20parking,%20loading,%20and%20stacking/Section%205.pdf`, kinds: ['driveway'], part: 'width', states: [8] },
  { bylaw: '85-1', clause: 'Section 6', url: `${K85}/Section%206%20-%20Off-Street%20Parking%20and%20Off-Street%20Loading.pdf`, kinds: ['parking'], part: 'place', states: [6] },
  { bylaw: '2019-051', clause: 'Table 7-2', url: `${K19}/SECTION%207%20-%20Residential%20(RES)%20Zones/Section%207.pdf`, kinds: ['rear_yard'], states: [7.5] },
  { bylaw: '2019-051', clause: 'Table 7-2', url: `${K19}/SECTION%207%20-%20Residential%20(RES)%20Zones/Section%207.pdf`, kinds: ['side_yard'], states: [1.2, 3] },
  { bylaw: '2019-051', clause: 'Table 7-2', url: `${K19}/SECTION%207%20-%20Residential%20(RES)%20Zones/Section%207.pdf`, kinds: ['front_yard', 'exterior_side_yard'], states: [4.5] },
  { bylaw: '85-1', clause: 'Section 38 (R-4)', url: `${K85}/Section%2038%20-%20Residential%20Four%20Zone%20(R-4).pdf`, kinds: ['side_yard'], states: [1.5] },
  { bylaw: '85-1', clause: 'Section 38 (R-4)', url: `${K85}/Section%2038%20-%20Residential%20Four%20Zone%20(R-4).pdf`, kinds: ['lot_frontage'], states: [9, 15] },
  { bylaw: '85-1', clause: 'Section 37 (R-3)', url: `${K85}/Section%2037%20-%20Residential%20Three%20Zone%20(R-3).pdf`, kinds: ['height'], states: [10.5] },
  // Places to look for the other numbers.
  { bylaw: '2019-051', clause: 'Section 4', url: `${K19}/SECTION%204%20-%20General%20Regulations/Section%204.pdf`, kinds: ['accessory_structure', 'encroachment'], states: [] },
  { bylaw: '2019-051', clause: 'Section 5', url: `${K19}/section%205%20-%20parking,%20loading,%20and%20stacking/Section%205.pdf`, kinds: ['driveway', 'parking'], states: [] },
  { bylaw: '2019-051', clause: 'Section 7', url: `${K19}/SECTION%207%20-%20Residential%20(RES)%20Zones/Section%207.pdf`, kinds: [...YARDS, 'height', 'lot_area', 'lot_frontage', 'lot_coverage', 'landscaping', 'floor_area', 'building_depth'], states: [] },
];

const BRAMPTON: BylawRef[] = [
  { bylaw: '270-2004', clause: 'Section 12.1 (R1A)', url: `${B04}/Section12.1_R1A.pdf`, kinds: ['rear_yard'], states: [7.5] },
  { bylaw: '270-2004', clause: 'Section 12.1 (R1A)', url: `${B04}/Section12.1_R1A.pdf`, kinds: ['side_yard'], states: [1.2, 1.8] },
  { bylaw: '270-2004', clause: 'Section 12.1 (R1A)', url: `${B04}/Section12.1_R1A.pdf`, kinds: ['front_yard'], states: [6] },
  { bylaw: '270-2004', clause: 'Section 11.2 (RE2)', url: `${B04}/Section11.2_RE2.pdf`, kinds: ['side_yard'], states: [7.5] },
  { bylaw: '270-2004', clause: 'Section 11.2 (RE2)', url: `${B04}/Section11.2_RE2.pdf`, kinds: ['rear_yard'], states: [15] },
  { bylaw: '270-2004', clause: 'Section 11.2 (RE2)', url: `${B04}/Section11.2_RE2.pdf`, kinds: ['front_yard'], states: [12] },
  { bylaw: '270-2004', clause: 'Section 11.2 (RE2)', url: `${B04}/Section11.2_RE2.pdf`, kinds: ['lot_frontage'], states: [45] },
  { bylaw: '270-2004', clause: 'Section 11.2 (RE2)', url: `${B04}/Section11.2_RE2.pdf`, kinds: ['height'], states: [10.6] },
  { bylaw: '270-2004', clause: 'Section 10', url: `${B04}/Section_10_Residential.pdf`, kinds: ['accessory_structure'], unit: 'm2', states: [15, 20] },
  { bylaw: '270-2004', clause: 'Section 10', url: `${B04}/Section_10_Residential.pdf`, kinds: ['driveway'], part: 'width', states: [4.9, 6.71] },
  { bylaw: '270-2004', clause: 'Section 10', url: `${B04}/Section_10_Residential.pdf`, kinds: ['accessory_structure', 'driveway', 'landscaping', 'parking', 'encroachment'], states: [] },
  { bylaw: '270-2004', clause: 'zone sections 11 to 16', url: 'https://www.brampton.ca/EN/Business/planning-development/zoning/Pages/ZoningOnline.aspx', kinds: [...YARDS, 'height', 'lot_area', 'lot_frontage', 'lot_coverage', 'floor_area', 'building_depth'], states: [] },
];

const REFS: Record<string, BylawRef[]> = { kitchener: KITCHENER, brampton: BRAMPTON };

/** What a clerk has to know about the by-laws of the city before trusting any number from earlier files. */
const CITY_NOTES: Record<string, { text: string; url: string }> = {
  kitchener: {
    text: 'Kitchener has two zoning by-laws in force: 2019-051 for most lots and 85-1 for the rest. Check which one covers this lot.',
    url: 'https://www.kitchener.ca/development-and-construction/zoning/zoning-bylaw/',
  },
  brampton: {
    text: 'Brampton passed a new zoning by-law, 14-2026, on February 4, 2026, and it is under appeal. The city applies both it and 270-2004, and the stricter rule wins. Most earlier files were decided under 270-2004.',
    url: 'https://www.brampton.ca/EN/City-Hall/Zoning-By-law-Review',
  },
};
export const cityNote = (city: string) => CITY_NOTES[city.toLowerCase()] ?? null;

/** The section for one number: first a section known to state it, then the place to look. */
export function whereToCheck(city: string, asked: { kind: Kind; unit: string; part: string; value: number }) {
  const fits = (REFS[city.toLowerCase()] ?? []).filter((r) => r.kinds.includes(asked.kind) && (!r.unit || r.unit === asked.unit) && (!r.part || r.part === asked.part));
  const stated = fits.find((r) => r.states.some((n) => Math.abs(n - asked.value) < 0.005));
  const ref = stated ?? fits.find((r) => !r.states.length);
  return ref ? { bylaw: ref.bylaw, clause: ref.clause, url: ref.url, statesNumber: !!stated } : null;
}
