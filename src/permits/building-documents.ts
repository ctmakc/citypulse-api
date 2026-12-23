// Generated from the reading log of the City's public pages (seen 22 December 2026). Names and conditions are in our own words: the City does not allow its text to be stored.
import type { BuildingKind, Condition } from './building';

export interface BuildingDocument {
  id: string;
  name: string;
  titles: string[];
  kinds: Partial<Record<BuildingKind, { when: Condition; basis: string; sourceUrl: string }>>;
}

export const BUILDING_DOCUMENTS: BuildingDocument[] = [
  {
    id: "application_form", name: "Application for a Permit to Construct or Demolish", titles: ["application for a permit to construct or demolish"],
    kinds: {
      new_house: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
      addition: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
      deck: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
      secondary_unit: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
      demolition: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
    },
  },
  {
    id: "applicant_authorization", name: "Building Permit Applicant Authorization Form", titles: ["applicant authorization", "building permit applicant authorization"],
    kinds: {
      new_house: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1"},
      addition: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1"},
      deck: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1"},
      secondary_unit: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1"},
      demolition: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1"},
    },
  },
  {
    id: "tree_declaration", name: "Tree Declaration Form", titles: ["tree declaration"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      addition: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      deck: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      secondary_unit: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      demolition: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
    },
  },
  {
    id: "tree_permit", name: "Tree Permit", titles: ["tree permit", "tree removal permit"],
    kinds: {
      new_house: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      addition: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      deck: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      secondary_unit: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
      demolition: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1"},
    },
  },
  {
    id: "applicable_laws_form", name: "Commonly Used Applicable Laws form", titles: ["commonly used applicable laws", "applicable laws"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
      demolition: {"when": "always", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition"},
      secondary_unit: {"when": "new_plumbing", "basis": "Vaughan: plumbing", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/general-construction-permits/plumbing"},
    },
  },
  {
    id: "minor_variance", name: "Committee of Adjustment decision", titles: ["notice of decision", "committee of adjustment decision"],
    kinds: {
      new_house: {"when": "zoning_noncompliant", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2"},
      addition: {"when": "zoning_noncompliant", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2"},
      deck: {"when": "zoning_noncompliant", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2"},
      secondary_unit: {"when": "zoning_noncompliant", "basis": "Vaughan: secondary suites guide, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=4"},
    },
  },
  {
    id: "mto_permit", name: "Ministry of Transportation permit", titles: ["building and land use permit"],
    kinds: {
      new_house: {"when": "near_provincial_highway", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1"},
      addition: {"when": "near_provincial_highway", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1"},
      deck: {"when": "near_provincial_highway", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1"},
    },
  },
  {
    id: "source_water_s59", name: "Clean Water Act section 59 notice", titles: ["section 59 notice", "clean water act"],
    kinds: {
      new_house: {"when": "wellhead_protection_area", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1"},
      addition: {"when": "wellhead_protection_area", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1"},
    },
  },
  {
    id: "site_plan_approval", name: "Site Plan Approval", titles: ["site plan approval", "site plan agreement"],
    kinds: {
      new_house: {"when": "site_plan_control", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2"},
      addition: {"when": "site_plan_control", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2"},
    },
  },
  {
    id: "construction_drawings", name: "Construction drawings, signed and dated", titles: ["construction drawings", "architectural drawings", "permit drawings"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
    },
  },
  {
    id: "site_plan", name: "Site plan", titles: ["site plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12"},
    },
  },
  {
    id: "foundation_plan", name: "Foundation plan", titles: ["foundation plan", "footing plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
    },
  },
  {
    id: "floor_plan", name: "Floor plan or framing plan", titles: ["floor plan", "framing plan", "ground floor plan", "main floor plan", "second floor plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
    },
  },
  {
    id: "roof_plan", name: "Roof plan", titles: ["roof plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
    },
  },
  {
    id: "elevations", name: "Elevations", titles: ["elevations", "elevation", "front elevation", "rear elevation", "side elevation", "building elevations"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
    },
  },
  {
    id: "sections_details", name: "Sections and details", titles: ["section", "sections", "cross section", "building section", "sections and details"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
    },
  },
  {
    id: "truss_drawings", name: "Engineered truss drawings", titles: ["truss layout", "truss drawings"],
    kinds: {
      new_house: {"when": "engineered_trusses", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "engineered_trusses", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
    },
  },
  {
    id: "floor_joists", name: "Engineered floor joist layout", titles: ["joist layout", "floor joist layout"],
    kinds: {
      new_house: {"when": "engineered_joists", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "engineered_joists", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
    },
  },
  {
    id: "beam_specs", name: "Engineered beam specifications", titles: ["beam specifications", "beam calculation"],
    kinds: {
      new_house: {"when": "engineered_beams", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "engineered_beams", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
    },
  },
  {
    id: "lot_grading_plan", name: "Lot grading plan", titles: ["lot grading plan", "grading plan"],
    kinds: {
      new_house: {"when": "lot_grading_required", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
      addition: {"when": "lot_grading_required", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
    },
  },
  {
    id: "schedule_1", name: "Schedule 1: Designer Information", titles: ["schedule 1", "designer information"],
    kinds: {
      new_house: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: Schedule 1, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Schedule%201%20Designer%20Information%20Form.pdf#page=1"},
      addition: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: Schedule 1, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Schedule%201%20Designer%20Information%20Form.pdf#page=1"},
      deck: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
      secondary_unit: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
      demolition: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition"},
    },
  },
  {
    id: "energy_efficiency_sb12", name: "Energy Efficiency Design Summary (SB-12)", titles: ["energy efficiency design summary"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      secondary_unit: {"when": "as_applicable", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "hvac_design", name: "Mechanical layout and heat loss calculation", titles: ["mechanical layout", "heat loss", "heat loss calculation", "heat loss and gain calculation", "mechanical design summary"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "plumbing_data_form", name: "Residential Plumbing Data Form", titles: ["residential plumbing data", "plumbing data form"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "new_plumbing", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      secondary_unit: {"when": "new_plumbing", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "sewage_installer", name: "Schedule 2: Sewage System Installer Information", titles: ["schedule 2", "sewage system installer"],
    kinds: {
      new_house: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      secondary_unit: {"when": "septic", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "septic_design", name: "Septic tank design", titles: ["septic tank design", "sewage system design"],
    kinds: {
      new_house: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      secondary_unit: {"when": "septic", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "septic_site_evaluation", name: "Sewage system site evaluation", titles: ["site evaluation"],
    kinds: {
      new_house: {"when": "septic", "basis": "By-law 168-2024, page 9", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=9"},
      addition: {"when": "septic", "basis": "By-law 168-2024, page 9", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=9"},
    },
  },
  {
    id: "trca_approval", name: "Conservation authority approval (TRCA)", titles: ["toronto and region conservation authority"],
    kinds: {
      new_house: {"when": "trca_regulated_area", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      addition: {"when": "trca_regulated_area", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions"},
      deck: {"when": "trca_regulated_area", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
      secondary_unit: {"when": "trca_regulated_area", "basis": "Vaughan: secondary suites guide, page 10", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=10"},
      demolition: {"when": "trca_regulated_area", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2"},
    },
  },
  {
    id: "heritage_permit", name: "Heritage Permit", titles: ["heritage permit"],
    kinds: {
      new_house: {"when": "heritage_designated", "basis": "Vaughan: heritage permits", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/cultural-heritage-preservation/heritage-review-permits-and-clearances"},
      addition: {"when": "heritage_designated", "basis": "Vaughan: heritage permits", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/cultural-heritage-preservation/heritage-review-permits-and-clearances"},
    },
  },
  {
    id: "heritage_clearance", name: "Heritage Clearance", titles: ["heritage clearance"],
    kinds: {
      new_house: {"when": "grading_or_soil_removal", "basis": "Vaughan: Heritage Clearance, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Heritage%20Clearance%20Application%202020.pdf#page=1"},
      addition: {"when": "grading_or_soil_removal", "basis": "Vaughan: Heritage Clearance, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Heritage%20Clearance%20Application%202020.pdf#page=1"},
    },
  },
  {
    id: "general_review_commitment", name: "Commitment to General Review by Architects and Engineers", titles: ["commitment to general review"],
    kinds: {
      new_house: {"when": "general_review_required", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4"},
      addition: {"when": "general_review_required", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4"},
      secondary_unit: {"when": "general_review_required", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4"},
      demolition: {"when": "engineer_required", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition"},
    },
  },
  {
    id: "owner_undertaking", name: "Owner's Letter of Undertaking", titles: ["letter of undertaking"],
    kinds: {
      new_house: {"when": "general_review_required", "basis": "Vaughan: letter of undertaking, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Owner%2527s%20Letter%20of%20Undertaking%20Form.pdf#page=1"},
      addition: {"when": "general_review_required", "basis": "Vaughan: letter of undertaking, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Owner%2527s%20Letter%20of%20Undertaking%20Form.pdf#page=1"},
    },
  },
  {
    id: "survey", name: "Plan of survey", titles: ["plan of survey", "survey", "surveyor s real property report"],
    kinds: {
      new_house: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17"},
      addition: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17"},
      deck: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17"},
      secondary_unit: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17"},
    },
  },
  {
    id: "alternative_solution", name: "Application for Alternative Solution", titles: ["alternative solution"],
    kinds: {
      new_house: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11"},
      addition: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11"},
      deck: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11"},
      secondary_unit: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11"},
    },
  },
  {
    id: "engineered_foundation", name: "Foundation design by a professional engineer", titles: ["underpinning", "foundation design"],
    kinds: {
      new_house: {"when": "underpinning_or_deep_foundation", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0"},
      addition: {"when": "underpinning_or_deep_foundation", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0"},
      secondary_unit: {"when": "underpinning_or_deep_foundation", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0"},
    },
  },
  {
    id: "grading_permit", name: "Grading permit", titles: ["grading permit", "infill grading permit"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: infill construction", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/residential-infill-construction"},
      addition: {"when": "always", "basis": "Vaughan: grading for additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-structure-or-addition"},
      deck: {"when": "lot_grading_required", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
    },
  },
  {
    id: "sealed_grading_plan", name: "Grading plan sealed by an engineer or surveyor", titles: [],
    kinds: {
      new_house: {"when": "infill_lot", "basis": "Vaughan: grading permit, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Grading%20Permit%20-%20Requirements.pdf#page=2"},
      addition: {"when": "addition_over_40m2", "basis": "Vaughan: grading permit, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Grading%20Permit%20-%20Requirements.pdf#page=2"},
    },
  },
  {
    id: "water_connection_confirmation", name: "Confirmation of the municipal water connection", titles: ["water connection"],
    kinds: {
      new_house: {"when": "municipal_water_not_metered", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4"},
    },
  },
  {
    id: "sewer_connection_application", name: "Application for a new sewer connection", titles: ["municipal sewer connection"],
    kinds: {
      new_house: {"when": "new_sewer_connection", "basis": "By-law 130-2022, page 35", "sourceUrl": "https://www.vaughan.ca/sites/default/files/130-2022.pdf#page=35"},
    },
  },
  {
    id: "record_of_site_condition", name: "Record of Site Condition", titles: ["record of site condition"],
    kinds: {
      new_house: {"when": "change_to_sensitive_use", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1"},
    },
  },
  {
    id: "certified_model", name: "Certified Model form", titles: ["certified model"],
    kinds: {
      new_house: {"when": "certified_model", "basis": "Vaughan: Certified Model, page 3", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Certified%20Model%20Information%20Form.pdf#page=3"},
    },
  },
  {
    id: "model_home_agreement", name: "Model home agreement", titles: ["model home agreement"],
    kinds: {
      new_house: {"when": "model_home", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6"},
    },
  },
  {
    id: "plan_view", name: "Deck plan with posts, joists, beams and stairs", titles: ["plan view", "deck plan", "deck framing plan"],
    kinds: {
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
    },
  },
  {
    id: "guard_details", name: "Guard or railing details", titles: ["guard details", "railing details", "guard detail"],
    kinds: {
      deck: {"when": "pre_engineered_guards", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
    },
  },
  {
    id: "heritage_approval", name: "Cultural Heritage approval", titles: ["cultural heritage approval", "cultural heritage"],
    kinds: {
      deck: {"when": "heritage_designated", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches"},
      secondary_unit: {"when": "heritage_designated", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
      demolition: {"when": "always", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition"},
    },
  },
  {
    id: "existing_plans", name: "Existing floor plans", titles: ["existing floor plans", "existing floor plan", "existing basement plan", "existing ground floor plan"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12"},
    },
  },
  {
    id: "proposed_plans", name: "Proposed floor plans", titles: ["proposed floor plans", "proposed floor plan", "proposed basement plan", "proposed ground floor plan"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12"},
    },
  },
  {
    id: "section", name: "Building section with fire separation", titles: ["building section", "section", "cross section"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12"},
    },
  },
  {
    id: "details", name: "Wall and ceiling details", titles: ["wall and ceiling details", "wall details", "construction details"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12"},
    },
  },
  {
    id: "ventilation_summary", name: "Ventilation summary", titles: ["ventilation summary"],
    kinds: {
      secondary_unit: {"when": "as_required_by_city", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "grading_approval", name: "Development Engineering approval of the grading", titles: ["development engineering"],
    kinds: {
      secondary_unit: {"when": "lot_grading_required", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "fire_service_notice", name: "Fire and Rescue Service notice", titles: ["fire and rescue service"],
    kinds: {
      secondary_unit: {"when": "existing_suite_fire_notice", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13"},
    },
  },
  {
    id: "separate_ventilation_form", name: "Residential Mechanical Ventilation Design Summary", titles: ["residential mechanical ventilation design summary"],
    kinds: {
      secondary_unit: {"when": "new_hvac", "basis": "Vaughan: ventilation summary, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2025-03/Residential%20Mechanical%20Ventilation%20Design%20Summary.pdf#page=1"},
    },
  },
  {
    id: "water_service_sizing", name: "Sizing of the water service pipe", titles: ["sizing of water service pipe"],
    kinds: {
      secondary_unit: {"when": "as_required_by_city", "basis": "Vaughan: water service sizing", "sourceUrl": "https://www.vaughan.ca/media/321526/download?inline"},
    },
  },
  {
    id: "survey_or_site_plan", name: "Survey or site plan showing the building", titles: ["plan of survey", "survey", "site plan"],
    kinds: {
      demolition: {"when": "always", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition"},
    },
  },
  {
    id: "engineer_report", name: "Engineer's report on the demolition", titles: ["engineer s report", "demolition report"],
    kinds: {
      demolition: {"when": "engineer_required", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition"},
    },
  },
  {
    id: "structural_description", name: "Description of the structure and the demolition method", titles: ["demolition method", "structural description"],
    kinds: {
      demolition: {"when": "engineer_required", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0"},
    },
  },
  {
    id: "heritage_clearance_form", name: "Heritage Clearance form", titles: ["heritage clearance"],
    kinds: {
      demolition: {"when": "always", "basis": "Vaughan: heritage permits", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/cultural-heritage-preservation/heritage-review-permits-and-clearances"},
    },
  },
  {
    id: "heritage_act_evidence", name: "Evidence on the Ontario Heritage Act", titles: ["ontario heritage act"],
    kinds: {
      demolition: {"when": "always", "basis": "By-law 168-2024, page 7", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=7"},
    },
  },
  {
    id: "sewer_disconnection", name: "Application to disconnect the sewer", titles: ["disconnect", "sewer disconnection"],
    kinds: {
      demolition: {"when": "municipal_sewer", "basis": "By-law 130-2022, page 36", "sourceUrl": "https://www.vaughan.ca/sites/default/files/130-2022.pdf#page=36"},
    },
  },
];
