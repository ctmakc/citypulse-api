/**
 * City of Vaughan rule set for a minor variance on a single detached dwelling
 * in the R3 zone. Every value was read from the City's public documents; the
 * reading log is docs/vaughan-intake-sources.md in the web repository.
 */
const ZBL =
  'https://vaughancloud.sharepoint.com/:f:/s/zb/Ehypq2tWUDtNjrSyk_jqQJ4BatQlxiMXi7MAZhmKotM2cA?e=BNuSRd';
/** By-law as enacted on 20 Oct 2021: a direct PDF, so a link can open the exact page. */
const ENACTED =
  'https://www.vaughan.ca/sites/default/files/City%20of%20Vaughan%20Comprehensive%20Zoning%20By-law%20001-2021%20FINAL.pdf';
const TABLE_7_4 = { sourceUrl: `${ENACTED}#page=110`, sourceNote: 'Opens page 110. Same value on page 111 of the current consolidation.' };
const TABLE_6_2 = { sourceUrl: `${ENACTED}#page=83`, sourceNote: 'Opens page 83. Same value on pages 81-82 of the current consolidation.' };
const SECTION_4_19 = { sourceUrl: ZBL, sourceNote: 'Opens the City folder: file 01, page 61. By-law 200-2024 deleted the older 33% row of Table 7-4.' };
const MV_DOCS =
  'https://vaughancloud.sharepoint.com/:b:/s/zb/EVjycHnWnUpNh3OA6kEGPkMBRRnP6LzOZ7CL6IYASQASLA?e=PVaevi';
const MV_PLAN =
  'https://vaughancloud.sharepoint.com/:b:/s/zb/EfcJDU05WQ9FhiNXbb38i3ABbnK9arq4Ni6qu3f-z50HRA?e=YCbZ7s';

export const RULESET = {
  id: 'VAU-ZBL001-R3-MV',
  version: '0.5',
  label: 'City of Vaughan By-law 001-2021, R3 zone, minor variance',
  source: 'Office consolidation of By-law 001-2021, file 01 in the City folder, consolidation date 24 Feb 2026 in its header',
  sourceUrl: ZBL,
  checkedOn: '2026-12-20',
};

export const MEASUREMENTS = [
  'rearYardM',
  'sideYardM',
  'lotCoveragePct',
  'heightM',
  'parkingSpaces',
  'frontLandscapePct',
] as const;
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
  unit: 'm' | '%' | 'spaces';
}

export const ZONING_RULES: ZoningRule[] = [
  { id: 'Z-01', key: 'rearYardM', rule: 'Minimum rear yard', clause: 'ZBL 001-2021 §7.2.3, Table 7-4 (R3)', ...TABLE_7_4, kind: 'min', limit: 6, unit: 'm' },
  { id: 'Z-02', key: 'sideYardM', rule: 'Minimum interior side yard', clause: 'ZBL 001-2021 §7.2.3, Table 7-4 (R3)', ...TABLE_7_4, kind: 'min', limit: 1.2, unit: 'm' },
  { id: 'Z-03', key: 'lotCoveragePct', rule: 'Maximum lot coverage', clause: 'ZBL 001-2021 §7.2.3, Table 7-4 (R3)', ...TABLE_7_4, kind: 'max', limit: 50, unit: '%' },
  { id: 'Z-04', key: 'heightM', rule: 'Maximum height', clause: 'ZBL 001-2021 §7.2.3, Table 7-4 (R3)', ...TABLE_7_4, kind: 'max', limit: 9.5, unit: 'm' },
  { id: 'Z-05', key: 'parkingSpaces', rule: 'Parking, single detached dwelling', clause: 'ZBL 001-2021 §6.3.5, Table 6-2', ...TABLE_6_2, kind: 'min', limit: 2, unit: 'spaces' },
  { id: 'Z-06', key: 'frontLandscapePct', rule: 'Front yard landscaping (lot frontage 12 m or more)', clause: 'ZBL 001-2021 §4.19.1(2)(b)', ...SECTION_4_19, kind: 'min', limit: 50, unit: '%' },
];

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
