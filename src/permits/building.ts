import { BUILDING_DOCUMENTS } from './building-documents';

/** Building permits for houses. Documents: building-documents.ts. */
export const BUILDING_KINDS = ['new_house', 'addition', 'deck', 'secondary_unit', 'demolition'] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];
export const PERMIT_KINDS = ['minor_variance', ...BUILDING_KINDS] as const;
export type PermitKind = (typeof PERMIT_KINDS)[number];
export const isBuilding = (k: string): k is BuildingKind => (BUILDING_KINDS as readonly string[]).includes(k);

/** How letters and the decision name the application. */
export const KIND_NAME: Record<PermitKind, string> = {
  minor_variance: 'minor variance',
  new_house: 'building permit, new house',
  addition: 'building permit, addition',
  deck: 'building permit, deck or porch',
  secondary_unit: 'building permit, secondary unit',
  demolition: 'demolition permit',
};

/** When the City asks for a document, in words. */
export const CONDITIONS = {
  always: 'Required for every application of this kind',
  applicant_is_agent: 'When someone applies for the owner',
  trees_20cm_affected: 'When the work harms a protected tree or comes close to one',
  zoning_noncompliant: 'When the project does not meet the zoning by-law',
  new_plumbing: 'When plumbing is added or changed',
  septic: 'When the house has a private septic system',
  designer_not_architect_or_engineer: 'When the designer is not an architect or a professional engineer',
  trca_regulated_area: 'When the lot is in an area regulated by the conservation authority',
  heritage_designated: 'For a heritage property',
  engineered_trusses: 'When engineered trusses are used',
  engineered_joists: 'When engineered floor joists are used',
  engineered_beams: 'When engineered beams are used',
  addition_over_40m2: 'When the addition is larger than 40 m²',
  infill_lot: 'For a new house between existing ones',
  municipal_sewer: 'When the building is connected to the municipal sewer',
  existing_suite_fire_notice: 'When the fire service has inspected an existing suite',
  pre_engineered_guards: 'When factory-made guards or railings are used',
  scope_of_work: 'Depends on the scope of work',
  as_applicable: 'Where it applies',
  as_required_by_city: 'When the City asks for it',
  engineer_required: 'When an engineer has to be involved',
  general_review_required: 'When an architect or engineer has to review the construction',
  survey_requested: 'When the City asks for the survey',
  lot_grading_required: 'When the grading of the lot changes',
  grading_or_soil_removal: 'When the work includes grading or removing soil',
  alternative_solution: 'When the design departs from the standard solutions of the Building Code',
  underpinning_or_deep_foundation: 'When the foundation is underpinned',
  near_provincial_highway: 'Near a provincial highway',
  wellhead_protection_area: 'In a wellhead protection area',
  site_plan_control: 'When site plan control applies',
  new_hvac: 'When heating or ventilation is changed',
  municipal_water_not_metered: 'When the municipal water supply is not fully metered',
  new_sewer_connection: 'When a new sewer connection is needed',
  change_to_sensitive_use: 'When land changes to a more sensitive use',
  certified_model: 'For a certified model',
  model_home: 'For a model home',
} as const;
export type Condition = keyof typeof CONDITIONS;

/** What the applicant is asked. Every other condition is left to a person at the city. */
export interface Question { id: string; text: string; hint?: string; kinds: BuildingKind[]; yes?: Condition[]; no?: Condition[] }
export const QUESTIONS: Question[] = [
  { id: 'agent', text: 'Are you applying for someone else who owns the property?', kinds: [...BUILDING_KINDS], yes: ['applicant_is_agent'] },
  { id: 'professional', text: 'Did an architect or a professional engineer make the drawings?', kinds: [...BUILDING_KINDS], no: ['designer_not_architect_or_engineer'] },
  { id: 'trees', text: 'Will the work harm a tree or come close to one?', hint: 'A private tree 20 cm or more across, or any public tree, on the lot or within 6 m of the work.', kinds: [...BUILDING_KINDS], yes: ['trees_20cm_affected'] },
  { id: 'conservation', text: 'Is the lot in an area regulated by the conservation authority?', kinds: [...BUILDING_KINDS], yes: ['trca_regulated_area'] },
  { id: 'heritage', text: 'Is it a heritage property?', kinds: ['new_house', 'addition', 'deck', 'secondary_unit'], yes: ['heritage_designated'] },
  { id: 'septic', text: 'Is there a private septic system?', kinds: ['new_house', 'addition', 'secondary_unit'], yes: ['septic'] },
  { id: 'plumbing', text: 'Does the work add or change plumbing?', kinds: ['addition', 'secondary_unit'], yes: ['new_plumbing'] },
  { id: 'engineered', text: 'Are engineered trusses, floor joists or beams used?', kinds: ['new_house', 'addition'], yes: ['engineered_trusses', 'engineered_joists', 'engineered_beams'] },
  { id: 'large', text: 'Is the addition larger than 40 m²?', kinds: ['addition'], yes: ['addition_over_40m2'] },
  { id: 'infill', text: 'Is the new house going up between existing ones?', kinds: ['new_house'], yes: ['infill_lot'] },
  { id: 'variance', text: 'Does the project need a minor variance?', kinds: ['deck', 'secondary_unit'], yes: ['zoning_noncompliant'] },
  { id: 'guards', text: 'Are the guards or railings factory-made?', kinds: ['deck'], yes: ['pre_engineered_guards'] },
  { id: 'existing', text: 'Has the fire service inspected an existing suite in the house?', kinds: ['secondary_unit'], yes: ['existing_suite_fire_notice'] },
  { id: 'sewer', text: 'Is the building connected to the municipal sewer?', kinds: ['demolition'], yes: ['municipal_sewer'] },
];
export type Answers = Record<string, 'yes' | 'no' | 'unsure'>;

/** true and false come from an answer; undefined means a person has to say. */
export function conditionsFrom(kind: BuildingKind, answers: Answers): Partial<Record<Condition, boolean>> {
  const out: Partial<Record<Condition, boolean>> = { always: true };
  for (const q of QUESTIONS.filter((x) => x.kinds.includes(kind))) {
    const a = answers[q.id];
    if (a !== 'yes' && a !== 'no') continue;
    for (const c of q.yes ?? []) out[c] = a === 'yes';
    for (const c of q.no ?? []) out[c] = a === 'no';
  }
  return out;
}

export const documentsOf = (kind: BuildingKind) =>
  BUILDING_DOCUMENTS.flatMap((d) => {
    const own = d.kinds[kind];
    return own ? [{ id: d.id, name: d.name, titles: d.titles, ...own }] : [];
  });
/** Sheets that together are the construction drawings. */
export const SHEETS = ['foundation_plan', 'floor_plan', 'roof_plan', 'elevations', 'sections_details'];

// ── Time for the review ─────────────────────────────────────────────────

const CODE = 'https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0';
export interface ReviewTime { days: number; basis: string; sourceUrl: string; note: string | null }
export function reviewTime(kind: BuildingKind): ReviewTime {
  const suite = kind === 'secondary_unit';
  return {
    days: suite ? 15 : 10,
    basis: 'Building Code, Div. C, 1.3.1.3',
    sourceUrl: CODE,
    note: suite ? 'A house with one unit above another falls under 15 days as we read the table. Mississauga and Waterloo use 15 days as well. Vaughan has not confirmed this reading.' : null,
  };
}

const DAY = 86_400_000;
const at = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** The n-th given weekday (1 = Monday) of a month. */
const nth = (y: number, m: number, weekday: number, n: number) => at(y, m, 1 + ((weekday - at(y, m, 1).getUTCDay() + 7) % 7) + (n - 1) * 7);
function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return at(y, Math.floor(n / 31), (n % 31) + 1);
}
/** Ontario holidays, with Easter Monday and Remembrance Day as in the Legislation Act, 2006. One that falls on a Sunday moves to the next free day. */
export function holidays(y: number): Set<string> {
  const sunday = easter(y).getTime();
  const victoria = at(y, 5, 24);
  const days = [
    at(y, 1, 1), nth(y, 2, 1, 3), new Date(sunday - 2 * DAY), new Date(sunday + DAY),
    new Date(victoria.getTime() - ((victoria.getUTCDay() + 6) % 7) * DAY),
    at(y, 7, 1), nth(y, 9, 1, 1), nth(y, 10, 1, 2), at(y, 11, 11), at(y, 12, 25), at(y, 12, 26),
  ];
  const out = new Set(days.map(iso));
  for (const d of days) {
    if (d.getUTCDay() !== 0) continue;
    let next = new Date(d.getTime() + DAY);
    while (out.has(iso(next))) next = new Date(next.getTime() + DAY);
    out.add(iso(next));
  }
  return out;
}
/** Counting starts the day after; Saturdays, Sundays and holidays do not count. Dates are those of Toronto. */
export function addBusinessDays(from: Date, days: number): string {
  let d = new Date(`${from.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' })}T00:00:00Z`);
  for (let left = days; left > 0; ) {
    d = new Date(d.getTime() + DAY);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6 && !holidays(d.getUTCFullYear()).has(iso(d))) left--;
  }
  return iso(d);
}
