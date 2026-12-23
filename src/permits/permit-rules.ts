import { HOUSE_NAME, limitsOf, type Known, type Lot, type Maybe } from './zones';
import { BUILDING_DOCUMENTS } from './building-documents';
import { CONDITIONS, KIND_NAME, conditionsFrom, documentsOf, isBuilding, type Answers, type PermitKind } from './building';

/**
 * City of Vaughan rule set: documents for a minor variance and the limits of the
 * residential zones (zones.ts). Every value was read from the City's public documents; the
 * reading log is docs/vaughan-intake-sources.md in the web repository.
 */
const ZBL =
  'https://vaughancloud.sharepoint.com/:f:/s/zb/Ehypq2tWUDtNjrSyk_jqQJ4BatQlxiMXi7MAZhmKotM2cA?e=BNuSRd';
/** By-law as enacted on 20 Oct 2021: a direct PDF, so a link can open the exact page. */
const ENACTED =
  'https://www.vaughan.ca/sites/default/files/City%20of%20Vaughan%20Comprehensive%20Zoning%20By-law%20001-2021%20FINAL.pdf';
const TABLE_7_4 = { sourceUrl: `${ENACTED}#page=110`, sourceNote: 'Opens page 110. Same value on page 111 of the current consolidation.' };
const TABLE_6_2 = { sourceUrl: `${ENACTED}#page=83`, sourceNote: 'Opens page 83. Same value on pages 81-82 of the current consolidation.' };
const SECTION_4_19 = { sourceUrl: ZBL };
const MV_DOCS =
  'https://vaughancloud.sharepoint.com/:b:/s/zb/EVjycHnWnUpNh3OA6kEGPkMBRRnP6LzOZ7CL6IYASQASLA?e=PVaevi';
const MV_PLAN =
  'https://vaughancloud.sharepoint.com/:b:/s/zb/EfcJDU05WQ9FhiNXbb38i3ABbnK9arq4Ni6qu3f-z50HRA?e=YCbZ7s';

export const RULESET = {
  id: 'VAU-ZBL001-MV',
  version: '1.0',
  label: 'City of Vaughan By-law 001-2021, minor variance',
  source: 'Office consolidation of By-law 001-2021, file 01 in the City folder, consolidation date 24 Feb 2026 in its header',
  sourceUrl: ZBL,
  checkedOn: '2026-12-22',
};

export const MEASUREMENTS = [
  'rearYardM',
  'sideYardM',
  'lotCoveragePct',
  'heightM',
  'parkingSpaces',
  'frontLandscapePct',
  'frontYardM',
  'exteriorSideYardM',
  'lotFrontageM',
  'lotAreaM2',
] as const;
/** The six a description and the drawings are read for. The others come from the form or a clerk. */
export const READ_MEASUREMENTS = MEASUREMENTS.slice(0, 6) as unknown as ReadMeasurement[];
export type ReadMeasurement = 'rearYardM' | 'sideYardM' | 'lotCoveragePct' | 'heightM' | 'parkingSpaces' | 'frontLandscapePct';
export type Measurement = (typeof MEASUREMENTS)[number];

export interface ZoningRule {
  id: string;
  key: Measurement;
  rule: string;
  clause: string;
  sourceUrl: string;
  /** What the reader finds behind the link. */
  sourceNote: string;
  kind: 'min' | 'max';
  limit: number;
  /** A yard within 90% of the limit may need no variance: Planning Act, s. 34 (1.4). */
  setback?: true;
  unit: 'm' | '%' | 'spaces' | 'm²';
  /** What changed the limit, in our own words. */
  note?: string;
  relaxed?: Maybe[];
  strict?: Maybe[];
  /** Left out of the check when nobody gave the number, except for a new house. */
  optional?: true;
}

/** The rules for one lot. Empty when the zone or the kind of house is not known. */
export function zoningRules(lot: Lot, known: Known = {}): { rules: ZoningRule[]; notCompared: string[] } {
  const found = limitsOf(lot, known);
  if (!found) return { rules: [], notCompared: [] };
  const { row, limits: l, notCompared } = found;
  // The enacted PDF opens on the exact page. It was compared with today's text for R3 only.
  const table = row.zone === 'R3' ? TABLE_7_4 : { sourceUrl: ZBL, sourceNote: `Opens the City folder: file 01, page ${row.page}.` };
  const size = { clause: `ZBL 001-2021 ${row.clause} (${row.zone})`, ...table };
  const yard = { ...size, kind: 'min' as const, unit: 'm' as const, setback: true as const };
  const rules: (ZoningRule | undefined)[] = [
    { id: 'Z-01', key: 'rearYardM', rule: 'Minimum rear yard', ...yard, ...l.rear },
    { id: 'Z-02', key: 'sideYardM', rule: 'Minimum interior side yard', ...yard, ...l.side },
    l.coverage && { id: 'Z-03', key: 'lotCoveragePct', rule: 'Maximum lot coverage', ...size, kind: 'max', unit: '%', ...l.coverage },
    { id: 'Z-04', key: 'heightM', rule: 'Maximum height', ...size, kind: 'max', unit: 'm', ...l.height },
    l.parking && { id: 'Z-05', key: 'parkingSpaces', rule: `Parking, ${HOUSE_NAME[row.house].toLowerCase()}`, clause: 'ZBL 001-2021 §6.3.5, Table 6-2', ...TABLE_6_2, kind: 'min', unit: 'spaces', ...l.parking },
    l.landscape && { id: 'Z-06', key: 'frontLandscapePct', rule: 'Front yard landscaping', clause: 'ZBL 001-2021 §4.19.1', ...SECTION_4_19, sourceNote: `Opens the City folder: file 01, page 61.${row.zone === 'R3' ? ' By-law 200-2024 deleted the older 33% row of Table 7-4.' : ''}`, kind: 'min', unit: '%', ...l.landscape },
    { id: 'Z-07', key: 'frontYardM', rule: 'Minimum front yard', optional: true, ...yard, ...l.front },
    l.exterior && { id: 'Z-08', key: 'exteriorSideYardM', rule: 'Minimum exterior side yard', ...(lot.corner === 'yes' ? {} : { optional: true as const }), ...yard, ...l.exterior },
    { id: 'Z-09', key: 'lotFrontageM', rule: 'Minimum lot frontage', optional: true, ...size, kind: 'min', unit: 'm', ...l.frontage },
    { id: 'Z-10', key: 'lotAreaM2', rule: 'Minimum lot area', optional: true, ...size, kind: 'min', unit: 'm²', ...l.area },
  ];
  return { rules: rules.filter((r) => !!r), notCompared };
}

export interface DocumentRule {
  id: string;
  name: string;
  /** What the document is called on its own pages. */
  titles: string[];
  basis: string;
  sourceUrl: string;
  when: 'always' | 'height' | 'septic' | 'condo';
  whenText: string;
}

const ALWAYS = 'Required for every application';
export const DOCUMENT_RULES: DocumentRule[] = [
  { id: 'D-01', name: 'Variance Chart', titles: ['variance chart'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'always', whenText: ALWAYS },
  { id: 'D-02', name: 'Structure Size Chart', titles: ['structure size chart'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'always', whenText: ALWAYS },
  { id: 'D-03', name: 'Structure Setback Chart', titles: ['structure setback chart', 'setback chart'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'always', whenText: ALWAYS },
  { id: 'D-04', name: 'Authorization Form (all registered owners)', titles: ['authorization form', 'authorization of owner', 'owner authorization'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'always', whenText: ALWAYS },
  { id: 'D-05', name: 'Permission to Enter & Acknowledgement of Public Information', titles: ['permission to enter'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'always', whenText: ALWAYS },
  { id: 'D-06', name: 'Sworn Declaration Form', titles: ['sworn declaration'], basis: 'Vaughan MV Required Documentation · O. Reg. 200/96', sourceUrl: MV_DOCS, when: 'always', whenText: ALWAYS },
  { id: 'D-07', name: 'Tree Declaration Form', titles: ['tree declaration'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'always', whenText: 'Required for every application, even with no trees on site' },
  { id: 'D-08', name: 'Site Plan (metric, variances circled)', titles: ['site plan'], basis: 'Vaughan MV Site Plan Requirements · O. Reg. 200/96', sourceUrl: MV_PLAN, when: 'always', whenText: ALWAYS },
  { id: 'D-09', name: 'Elevation drawing', titles: ['elevation', 'elevations', 'front elevation', 'rear elevation', 'elevation drawing'], basis: 'Vaughan MV Site Plan Requirements', sourceUrl: MV_PLAN, when: 'height', whenText: 'Only when a height variance is needed' },
  { id: 'D-10', name: 'Septic Form', titles: ['septic form', 'septic system'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'septic', whenText: 'Only for a lot on a private septic system' },
  { id: 'D-11', name: 'Condominium Corporation authorization letter', titles: ['condominium corporation'], basis: 'Vaughan MV Required Documentation', sourceUrl: MV_DOCS, when: 'condo', whenText: 'Only for condominium property' },
];

/** One line of a completeness list, for any kind of permit. */
export interface ListedDocument { id: string; name: string; titles: string[]; basis: string; sourceUrl: string; whenText: string; needed: boolean | undefined }

/** Which documents the City asks for. `needed` is undefined when a person has to say. */
export function documentList(kind: PermitKind, facts: { septic: boolean; condo: boolean; answers: Answers; heightFails: boolean; variance: boolean | undefined }): ListedDocument[] {
  if (!isBuilding(kind)) {
    const applies = { always: true, height: facts.heightFails, septic: facts.septic, condo: facts.condo };
    return DOCUMENT_RULES.map(({ when, ...d }) => ({ ...d, needed: applies[when] }));
  }
  const known = conditionsFrom(kind, facts.answers);
  if (facts.variance !== undefined) known.zoning_noncompliant = facts.variance;
  return documentsOf(kind).map(({ when, ...d }) => ({ ...d, whenText: CONDITIONS[when], needed: known[when] }));
}
export const titlesOf = (kind: PermitKind): { id: string; name: string; titles: string[] }[] => (isBuilding(kind) ? documentsOf(kind) : DOCUMENT_RULES);
export const ALL_DOCUMENT_IDS = [...DOCUMENT_RULES.map((d) => d.id), ...BUILDING_DOCUMENTS.map((d) => d.id)];
export const documentName = (id: string | null) => DOCUMENT_RULES.find((d) => d.id === id)?.name ?? BUILDING_DOCUMENTS.find((d) => d.id === id)?.name ?? 'another document';
/** A house or an addition is measured against the yards of the zone. Decks, suites and demolition are not. */
export const zoningApplies = (kind: PermitKind) => kind === 'minor_variance' || kind === 'new_house' || kind === 'addition';

export function rulesetOf(kind: PermitKind, lot?: Lot): Omit<typeof RULESET, 'sourceUrl'> & { sourceUrl: string } {
  const zone = lot && limitsOf(lot) && zoningApplies(kind) ? lot.zone : null;
  if (!isBuilding(kind)) return zone ? { ...RULESET, id: `VAU-ZBL001-${zone}-MV`, label: `City of Vaughan By-law 001-2021, ${zone} zone, minor variance` } : RULESET;
  return {
    id: `VAU-BP-${kind}${zone ? `-${zone}` : ''}`, version: '1.1', checkedOn: '2026-12-22',
    label: `City of Vaughan, documents for a ${KIND_NAME[kind]}${zone ? `, and the ${zone} zone of By-law 001-2021` : ''}`,
    source: 'By-law 168-2024 and the building permit pages of the City',
    sourceUrl: 'https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf',
  };
}
