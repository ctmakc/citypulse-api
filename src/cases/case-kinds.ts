/** What a variance can be about. Shared by the loader, the search and the answer. */
export const KINDS = {
  rear_yard: 'Rear yard',
  side_yard: 'Interior side yard',
  exterior_side_yard: 'Exterior side yard',
  front_yard: 'Front yard',
  lot_coverage: 'Lot coverage',
  height: 'Building height',
  parking: 'Parking spaces',
  landscaping: 'Landscaping',
  lot_area: 'Lot area',
  lot_frontage: 'Lot frontage',
  floor_area: 'Floor area',
  accessory_structure: 'Accessory structure',
  driveway: 'Driveway',
  building_depth: 'Building depth',
  encroachment: 'Encroachment into a yard',
  other: 'Other standard',
} as const;
export type Kind = keyof typeof KINDS;
export const KIND_KEYS = Object.keys(KINDS) as Kind[];

/** Kinds where going over the number is the departure, used when the caller does not say which way the rule goes. */
export const MAX_KINDS: Kind[] = ['lot_coverage', 'height', 'floor_area', 'building_depth', 'encroachment', 'driveway'];

/** Kinds that the reader of plans treats as a setback from a lot line. */
export const SETBACKS: Kind[] = ['rear_yard', 'side_yard', 'exterior_side_yard', 'front_yard'];

/**
 * One kind can hold several standards: a parking space has a width, a length and a distance from the street.
 * Only files about the same part are compared when a standard is looked up. First match wins.
 */
export const PARTS: Partial<Record<Kind, [string, RegExp][]>> = {
  driveway: [['width', /width|wide/i], ['place', /setback|distance|from the/i]],
  parking: [['width', /width|wide/i], ['length', /length|long/i], ['place', /street|setback|lot line|property line/i]],
  height: [['building', /building height|dwelling/i]],
  side_yard: [['garage', /garage|carport/i], ['porch', /porch|stair|deck|balcon/i]],
  rear_yard: [['deck', /deck|porch|balcon|stair|patio/i]],
  front_yard: [['garage', /garage|carport/i], ['porch', /porch|stair|veranda/i]],
  landscaping: [['front', /front/i]],
};

export interface Theme {
  key: string;
  label: string;
  re: RegExp;
}

/** Conditions that committees attach, grouped so that "usual" can be counted. First match wins per theme, a text may match several. */
export const CONDITION_THEMES: Theme[] = [
  { key: 'as_drawn', label: 'Build in line with the submitted drawings', re: /(in accordance with|in conformity with|substantially (in|as)|as shown on|according to|comply with|consistent with|in general conformity)[^.]{0,80}(plan|drawing|sketch|elevation|survey)/i },
  { key: 'only_this', label: 'The variance covers only this building', re: /(only (apply|applies|to the)|apply only|restricted to|limited to|for the life of|remains? (standing|in existence))/i },
  { key: 'trees', label: 'Trees: permit, protection or replanting', re: /\b(trees?|forestry|arborist|tree protection|canopy|TPZ)\b/i },
  { key: 'conservation', label: 'Conservation authority clearance or fee', re: /\b(TRCA|conservation authority|LSRCA|RVCA|MVCA|NVCA|CVC|HCA|O\.? ?Reg\.? ?(166|41)\/)/i },
  { key: 'grading', label: 'Grading, drainage or stormwater plan', re: /\b(grading|drainage|storm ?water|servicing|soakaway|infiltration|runoff)\b/i },
  { key: 'privacy', label: 'Privacy screen, fence or frosted window', re: /\b(privacy|opaque|frosted|screen(ing)?|fence)\b/i },
  { key: 'landscape', label: 'Landscaping plan or soft landscaping', re: /\b(landscap\w*|soft surface|planting)\b/i },
  { key: 'permit', label: 'Building permit within a set time', re: /\bbuilding permit\b/i },
  { key: 'encroach', label: 'Encroachment or road agreement', re: /\b(encroachment agreement|curb|road (widening|allowance|occupancy)|boulevard|access permit)\b/i },
  { key: 'fees', label: 'Fees, taxes or parkland payment', re: /\b(fees?|payment|paid|taxes|cash-in-lieu|securit(y|ies)|letter of credit)\b/i },
  { key: 'heritage', label: 'Heritage review', re: /\bheritage\b/i },
];

/** Grounds that decisions give when they refuse. */
export const REFUSAL_THEMES: Theme[] = [
  { key: 'minor', label: 'The variance is not minor', re: /\bnot\b[^.;]{0,60}\bminor\b|\bminor\b[^.;]{0,40}\bnot (met|satisf)/i },
  { key: 'zbl', label: 'The intent of the zoning by-law is not kept', re: /(intent|purpose)[^.;]{0,60}zoning by-?law[^.;]{0,60}\bnot\b|\bnot\b[^.;]{0,90}(intent|purpose)[^.;]{0,60}zoning/i },
  { key: 'op', label: 'The intent of the official plan is not kept', re: /(intent|purpose)[^.;]{0,60}official plan[^.;]{0,60}\bnot\b|\bnot\b[^.;]{0,90}(intent|purpose)[^.;]{0,60}official plan/i },
  { key: 'desirable', label: 'Not desirable for the appropriate development of the land', re: /\bnot\b[^.;]{0,60}\b(desirable|appropriate)\b/i },
  { key: 'character', label: 'Out of character with the street', re: /\b(character|streetscape|out of keeping|incompatib\w+|not compatible|fit in)\b/i },
  { key: 'massing', label: 'Too large: massing, scale or overbuilding', re: /\b(massing|scale|overbuil\w+|over-?development|too (large|big)|bulk|size of the)\b/i },
  { key: 'privacy', label: 'Privacy, overlook or shadow on neighbours', re: /\b(privacy|overlook\w*|shadow\w*|sunlight|loss of light)\b/i },
  { key: 'drainage', label: 'Drainage or flooding not resolved', re: /\b(drainage|flood\w*|storm ?water|runoff|grading)\b/i },
  { key: 'parking', label: 'Parking or traffic not resolved', re: /\b(parking|traffic)\b/i },
  { key: 'evidence', label: 'Information or evidence was missing', re: /\b(insufficient|not enough|lack of|no evidence|did not (provide|submit|demonstrate|attend|appear)|failed to|not (been )?(demonstrated|provided|submitted)|missing|incomplete|absence of)\b/i },
  { key: 'alternative', label: 'A compliant design was possible', re: /\b(alternative|could (be )?(re)?design\w*|as-of-right|can be (built|accommodated)|no (need|reason))\b/i },
];

/** Type of work, read from the description by plain words. Order matters: the first match names the work. */
export const WORK_TYPES: Theme[] = [
  { key: 'legalize', label: 'Legalizing work that is already built', re: /\b(legali[sz]e|maintain (the|an|a|existing)|without (a|an|the)?\s*(authorized )?(building )?permit|as[- ]built)\b/i },
  { key: 'suite', label: 'Additional dwelling unit', re: /\b(secondary suite|additional (residential|dwelling) unit|garden suite|laneway suite|laneway house|coach house|second unit|accessory apartment|basement apartment|triplex|fourplex|duplex)\b/i },
  { key: 'new_house', label: 'New house', re: /\b(new|replacement)\b[^.]{0,60}\b(detached|semi-detached|dwelling|house|residence)\b/i },
  { key: 'rear_addition', label: 'Rear addition', re: /\brear\b[^.]{0,60}\b(addition|extension)\b|\b(addition|extension)\b[^.]{0,40}\b(rear|back)\b/i },
  { key: 'upper_addition', label: 'Added storey', re: /\b(second|third|2nd|3rd|two|three)[- ]?stor(e)?y\b[^.]{0,40}\baddition\b/i },
  { key: 'addition', label: 'Addition to a house', re: /\b(addition|extension|enlarge)\b/i },
  { key: 'garage', label: 'Garage or carport', re: /\b(garage|carport)\b/i },
  { key: 'accessory', label: 'Shed, cabana or other accessory building', re: /\b(shed|cabana|gazebo|pergola|accessory|ancillary|pool house)\b/i },
  { key: 'deck_porch', label: 'Deck, porch or balcony', re: /\b(deck|porch|balcony|platform|canopy|verandah?)\b/i },
  { key: 'walkout', label: 'Basement walkout', re: /\b(walk-?out|walk-?up|basement (entrance|stair\w*))\b/i },
  { key: 'pool', label: 'Swimming pool', re: /\bpool\b/i },
  { key: 'parking_pad', label: 'Parking pad or driveway', re: /\b(parking (pad|space)|driveway)\b/i },
];

export function workType(text: string | null | undefined): Theme | null {
  return (text && WORK_TYPES.find((w) => w.re.test(text))) || null;
}

/** The by-law's own definition of what is being measured. */
export const DEFINITION_OF: Partial<Record<Kind, RegExp>> = {
  rear_yard: /: Yard, rear$/,
  side_yard: /: Yard, interior side$/,
  exterior_side_yard: /: Yard, exterior side$/,
  front_yard: /: Yard, front$/,
  lot_coverage: /: Lot coverage$/,
  height: /: Height$/,
  landscaping: /: Landscape, soft$/,
  lot_area: /: Lot area$/,
  lot_frontage: /: Lot frontage$/,
  floor_area: /: Gross floor area$/,
  driveway: /: Driveway width$/,
};

/** General provisions that belong to a kind of work, found by the title of the provision. */
export const LAW_BY_WORK: { work: RegExp; title: RegExp }[] = [
  { work: /\b(deck|platform|patio)\b/i, title: /uncovered platform/i },
  { work: /\b(porch|verandah?|portico)\b/i, title: /\bporch\b/i },
  { work: /\bbalcony\b/i, title: /balcony, for single/i },
  { work: /\b(garage|carport)\b/i, title: /detached private garages/i },
  { work: /\bpool\b/i, title: /swimming pools/i },
  { work: /\b(shed|cabana|gazebo|pergola|accessory|ancillary)\b/i, title: /accessory buildings|^maximum height$/i },
  { work: /\b(additional (residential|dwelling) unit|secondary suite|basement apartment|garden suite|laneway)\b/i, title: /(additional|secondary) (residential|dwelling|suite)/i },
];

/** Unit a number is taken in when the request does not name one. Metres and parking spaces must never be compared. */
export const unitOf = (kind: Kind): string => ({ lot_coverage: '%', landscaping: '%', lot_area: 'm2', floor_area: 'm2', parking: 'spaces' })[kind as string] ?? 'm';
