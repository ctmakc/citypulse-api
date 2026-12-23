// Generated from the reading log of the City's public pages (seen 22 December 2026). Every quote was compared with its source.
import type { BuildingKind, Condition } from './building';

export interface BuildingDocument {
  id: string;
  name: string;
  titles: string[];
  kinds: Partial<Record<BuildingKind, { when: Condition; basis: string; sourceUrl: string; quote: string }>>;
}

export const BUILDING_DOCUMENTS: BuildingDocument[] = [
  {
    id: "application_form", name: "Application for a Permit to Construct or Demolish", titles: ["application for a permit to construct or demolish"],
    kinds: {
      new_house: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "Every application for a Permit to construct a building under section 8 of the Act, shall be made by the Applicant on the form “Application for a Permit to Construct or Demolish”, as prescribed by the province"},
      addition: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "Every application for a Permit to construct a building under section 8 of the Act, shall be made by the Applicant on the form “Application for a Permit to Construct or Demolish”, as prescribed by the province"},
      deck: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "Every application for a Permit to construct a building under section 8 of the Act, shall be made by the Applicant on the form “Application for a Permit to Construct or Demolish”, as prescribed by the province"},
      secondary_unit: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "Every application for a Permit to construct a building under section 8 of the Act, shall be made by the Applicant on the form “Application for a Permit to Construct or Demolish”, as prescribed by the province"},
      demolition: {"when": "always", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "Every application for a Permit to demolish a building under section 8 of the Act, shall be made by the Applicant on the form “Application for a Permit to Construct or"},
    },
  },
  {
    id: "applicant_authorization", name: "Building Permit Applicant Authorization Form", titles: ["applicant authorization", "building permit applicant authorization"],
    kinds: {
      new_house: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1", "quote": "This form must be completed for all building permit applications where the applicant is the Owner’s Agent"},
      addition: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1", "quote": "This form must be completed for all building permit applications where the applicant is the Owner’s Agent"},
      deck: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1", "quote": "This form must be completed for all building permit applications where the applicant is the Owner’s Agent"},
      secondary_unit: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1", "quote": "This form must be completed for all building permit applications where the applicant is the Owner’s Agent"},
      demolition: {"when": "applicant_is_agent", "basis": "Vaughan: authorization form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Building%20Permit%20Applicant%20Authorization%20Form.pdf#page=1", "quote": "This form must be completed for all building permit applications where the applicant is the Owner’s Agent"},
    },
  },
  {
    id: "tree_declaration", name: "Tree Declaration Form", titles: ["tree declaration"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "requires that this form is completed and attached to any Committee of Adjustment Application and to any Building, Demolition, or Site Alteration Permit"},
      addition: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "requires that this form is completed and attached to any Committee of Adjustment Application and to any Building, Demolition, or Site Alteration Permit"},
      deck: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "requires that this form is completed and attached to any Committee of Adjustment Application and to any Building, Demolition, or Site Alteration Permit"},
      secondary_unit: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "requires that this form is completed and attached to any Committee of Adjustment Application and to any Building, Demolition, or Site Alteration Permit"},
      demolition: {"when": "always", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "requires that this form is completed and attached to any Committee of Adjustment Application and to any Building, Demolition, or Site Alteration Permit"},
    },
  },
  {
    id: "tree_permit", name: "Tree Permit", titles: ["tree permit", "tree removal permit"],
    kinds: {
      new_house: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "You must apply for a Tree Permit from Forestry Services and attach a copy."},
      addition: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "You must apply for a Tree Permit from Forestry Services and attach a copy."},
      deck: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "You must apply for a Tree Permit from Forestry Services and attach a copy."},
      secondary_unit: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "You must apply for a Tree Permit from Forestry Services and attach a copy."},
      demolition: {"when": "trees_20cm_affected", "basis": "Vaughan: Tree Declaration Form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/TREE%2520DECLARATION%2520FORM.pdf#page=1", "quote": "You must apply for a Tree Permit from Forestry Services and attach a copy."},
    },
  },
  {
    id: "applicable_laws_form", name: "Commonly Used Applicable Laws form", titles: ["commonly used applicable laws", "applicable laws"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Commonly Used Applicable Laws & Building Permits"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Commonly Used Applicable Laws & Building Permits"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Commonly Used Applicable Laws & Building Permits"},
      demolition: {"when": "always", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition", "quote": "Commonly Used Applicable Laws & Building Permits"},
      secondary_unit: {"when": "new_plumbing", "basis": "Vaughan: plumbing", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/general-construction-permits/plumbing", "quote": "Commonly Used Applicable Laws & Building Permits"},
    },
  },
  {
    id: "minor_variance", name: "Committee of Adjustment decision", titles: ["notice of decision", "committee of adjustment decision"],
    kinds: {
      new_house: {"when": "zoning_noncompliant", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2", "quote": "If your project doesn’t comply with any part of the zoning by-law, a minor variance or rezoning must be obtained before any building permit can be issued."},
      addition: {"when": "zoning_noncompliant", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2", "quote": "If your project doesn’t comply with any part of the zoning by-law, a minor variance or rezoning must be obtained before any building permit can be issued."},
      deck: {"when": "zoning_noncompliant", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2", "quote": "If your project doesn’t comply with any part of the zoning by-law, a minor variance or rezoning must be obtained before any building permit can be issued."},
      secondary_unit: {"when": "zoning_noncompliant", "basis": "Vaughan: secondary suites guide, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=4", "quote": "The applicant may apply for a minor variance through the Committee of Adjustment to request relief from the Zoning By-law"},
    },
  },
  {
    id: "mto_permit", name: "Ministry of Transportation permit", titles: ["building and land use permit"],
    kinds: {
      new_house: {"when": "near_provincial_highway", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1", "quote": "Is the property within 45 m of a highway or 180 m from any highway intersection?"},
      addition: {"when": "near_provincial_highway", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1", "quote": "Is the property within 45 m of a highway or 180 m from any highway intersection?"},
      deck: {"when": "near_provincial_highway", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1", "quote": "Is the property within 45 m of a highway or 180 m from any highway intersection?"},
    },
  },
  {
    id: "source_water_s59", name: "Clean Water Act section 59 notice", titles: ["section 59 notice", "clean water act"],
    kinds: {
      new_house: {"when": "wellhead_protection_area", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1", "quote": "Does the project involve construction of a new building or addition within Wellhead Protection Area A, B, or C?"},
      addition: {"when": "wellhead_protection_area", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1", "quote": "Does the project involve construction of a new building or addition within Wellhead Protection Area A, B, or C?"},
    },
  },
  {
    id: "site_plan_approval", name: "Site Plan Approval", titles: ["site plan approval", "site plan agreement"],
    kinds: {
      new_house: {"when": "site_plan_control", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2", "quote": "Site Plan Approval is required for most new buildings and additions including some houses and accessory structures."},
      addition: {"when": "site_plan_control", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2", "quote": "Site Plan Approval is required for most new buildings and additions including some houses and accessory structures."},
    },
  },
  {
    id: "construction_drawings", name: "Construction drawings, signed and dated", titles: ["construction drawings", "architectural drawings", "permit drawings"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Drawings are to be fully dimensioned, signed and dated"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Drawings are to be fully dimensioned, signed and dated"},
    },
  },
  {
    id: "site_plan", name: "Site plan", titles: ["site plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Site plan"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Site plan"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "A property survey or site plan – including the location of the proposed deck and dimensions indicating the distance from the deck edges to adjacent property lines"},
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12", "quote": "location and dimension of parking spots"},
    },
  },
  {
    id: "foundation_plan", name: "Foundation plan", titles: ["foundation plan", "footing plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Foundation plan"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Foundation plan"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Foundation plan – including posthole location and spacing"},
    },
  },
  {
    id: "floor_plan", name: "Floor plan or framing plan", titles: ["floor plan", "framing plan", "ground floor plan", "main floor plan", "second floor plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Floor plan or framing plan"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Floor plan or framing plan"},
    },
  },
  {
    id: "roof_plan", name: "Roof plan", titles: ["roof plan"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Roof plan"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Roof plan"},
    },
  },
  {
    id: "elevations", name: "Elevations", titles: ["elevations", "elevation", "front elevation", "rear elevation", "side elevation", "building elevations"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Building elevation"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Building elevation"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Elevations – including all side elevations of the deck"},
    },
  },
  {
    id: "sections_details", name: "Sections and details", titles: ["section", "sections", "cross section", "building section", "sections and details"],
    kinds: {
      new_house: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Sections and details"},
      addition: {"when": "scope_of_work", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Sections and details"},
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "cross-sectional view detailing proposed construction, posthole depth, deck height, guard or railing height and design, connection detail to adjacent building, etc."},
    },
  },
  {
    id: "truss_drawings", name: "Engineered truss drawings", titles: ["truss layout", "truss drawings"],
    kinds: {
      new_house: {"when": "engineered_trusses", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Engineered truss drawings and layout (if applicable)"},
      addition: {"when": "engineered_trusses", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Engineered truss drawings and layout (if applicable)"},
    },
  },
  {
    id: "floor_joists", name: "Engineered floor joist layout", titles: ["joist layout", "floor joist layout"],
    kinds: {
      new_house: {"when": "engineered_joists", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Engineered floor joist specifications and layouts (if applicable)"},
      addition: {"when": "engineered_joists", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Engineered floor joist specifications and layouts (if applicable)"},
    },
  },
  {
    id: "beam_specs", name: "Engineered beam specifications", titles: ["beam specifications", "beam calculation"],
    kinds: {
      new_house: {"when": "engineered_beams", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Engineered beam specifications (if applicable)"},
      addition: {"when": "engineered_beams", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Engineered beam specifications (if applicable)"},
    },
  },
  {
    id: "lot_grading_plan", name: "Lot grading plan", titles: ["lot grading plan", "grading plan"],
    kinds: {
      new_house: {"when": "lot_grading_required", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "a lot grading plan that has been filed and accepted by the City’s Engineering Department, when required by the City"},
      addition: {"when": "lot_grading_required", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "a lot grading plan that has been filed and accepted by the City’s Engineering Department, when required by the City"},
    },
  },
  {
    id: "schedule_1", name: "Schedule 1: Designer Information", titles: ["schedule 1", "designer information"],
    kinds: {
      new_house: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: Schedule 1, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Schedule%201%20Designer%20Information%20Form.pdf#page=1", "quote": "Use one form for each individual who reviews and takes responsibility for design activities with respect to the project."},
      addition: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: Schedule 1, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Schedule%201%20Designer%20Information%20Form.pdf#page=1", "quote": "Use one form for each individual who reviews and takes responsibility for design activities with respect to the project."},
      deck: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Schedule 1 Designer Information Form"},
      secondary_unit: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Schedule 1 Designer Information"},
      demolition: {"when": "designer_not_architect_or_engineer", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition", "quote": "Schedule 1 Designer Information Form (PDF) (as required)"},
    },
  },
  {
    id: "energy_efficiency_sb12", name: "Energy Efficiency Design Summary (SB-12)", titles: ["energy efficiency design summary"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Energy Efficiency Design Summary Form (SB-12 Compliance Requirements)"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Energy Efficiency Design Summary Form (SB-12 Compliance Requirements)"},
      secondary_unit: {"when": "as_applicable", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Energy Efficiency Design Summary"},
    },
  },
  {
    id: "hvac_design", name: "Mechanical layout and heat loss calculation", titles: ["mechanical layout", "heat loss", "heat loss calculation", "heat loss and gain calculation", "mechanical design summary"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "A PDF copy of the mechanical layout and heat loss or gain calculations and mechanical summary form"},
      addition: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "A PDF copy of the mechanical layout and heat loss or gain calculations and mechanical summary form"},
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "mechanical design layout and heat loss"},
    },
  },
  {
    id: "plumbing_data_form", name: "Residential Plumbing Data Form", titles: ["residential plumbing data", "plumbing data form"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Residential Plumbing Data Form"},
      addition: {"when": "new_plumbing", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Residential Plumbing Data Form"},
      secondary_unit: {"when": "new_plumbing", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Residential Plumbing Data"},
    },
  },
  {
    id: "sewage_installer", name: "Schedule 2: Sewage System Installer Information", titles: ["schedule 2", "sewage system installer"],
    kinds: {
      new_house: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Sewage System Installer Information Form (if applicable)"},
      addition: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Sewage System Installer Information Form (if applicable)"},
      secondary_unit: {"when": "septic", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Sewage System Designer and Installer Information"},
    },
  },
  {
    id: "septic_design", name: "Septic tank design", titles: ["septic tank design", "sewage system design"],
    kinds: {
      new_house: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Septic tank design (if applicable)"},
      addition: {"when": "septic", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Septic tank design (if applicable)"},
      secondary_unit: {"when": "septic", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "provide new septic system design to accommodate"},
    },
  },
  {
    id: "septic_site_evaluation", name: "Sewage system site evaluation", titles: ["site evaluation"],
    kinds: {
      new_house: {"when": "septic", "basis": "By-law 168-2024, page 9", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=9", "quote": "a site evaluation which includes the following"},
      addition: {"when": "septic", "basis": "By-law 168-2024, page 9", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=9", "quote": "a site evaluation which includes the following"},
    },
  },
  {
    id: "trca_approval", name: "Conservation authority approval (TRCA)", titles: ["toronto and region conservation authority"],
    kinds: {
      new_house: {"when": "trca_regulated_area", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Approval from Toronto and Region Conservation Authority (if applicable)"},
      addition: {"when": "trca_regulated_area", "basis": "Vaughan: new houses and additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-houses-and-additions", "quote": "Approval from Toronto and Region Conservation Authority (if applicable)"},
      deck: {"when": "trca_regulated_area", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Approval from Toronto and Region Conservation Authority (if applicable)"},
      secondary_unit: {"when": "trca_regulated_area", "basis": "Vaughan: secondary suites guide, page 10", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=10", "quote": "Toronto and Region Conservation Authority (TRCA)"},
      demolition: {"when": "trca_regulated_area", "basis": "Vaughan: applicable laws form, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=2", "quote": "Development within TRCA regulated areas may require a permit from the TRCA before any building permit can be issued."},
    },
  },
  {
    id: "heritage_permit", name: "Heritage Permit", titles: ["heritage permit"],
    kinds: {
      new_house: {"when": "heritage_designated", "basis": "Vaughan: heritage permits", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/cultural-heritage-preservation/heritage-review-permits-and-clearances", "quote": "A Heritage Permit is required for any work that changes the appearance of these properties and is obtained through a successful Heritage Review."},
      addition: {"when": "heritage_designated", "basis": "Vaughan: heritage permits", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/cultural-heritage-preservation/heritage-review-permits-and-clearances", "quote": "A Heritage Permit is required for any work that changes the appearance of these properties and is obtained through a successful Heritage Review."},
    },
  },
  {
    id: "heritage_clearance", name: "Heritage Clearance", titles: ["heritage clearance"],
    kinds: {
      new_house: {"when": "grading_or_soil_removal", "basis": "Vaughan: Heritage Clearance, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Heritage%20Clearance%20Application%202020.pdf#page=1", "quote": "require Heritage Clearance before receiving a permit for: Building, Grading, Demolition or Top Soil Removal."},
      addition: {"when": "grading_or_soil_removal", "basis": "Vaughan: Heritage Clearance, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Heritage%20Clearance%20Application%202020.pdf#page=1", "quote": "require Heritage Clearance before receiving a permit for: Building, Grading, Demolition or Top Soil Removal."},
    },
  },
  {
    id: "general_review_commitment", name: "Commitment to General Review by Architects and Engineers", titles: ["commitment to general review"],
    kinds: {
      new_house: {"when": "general_review_required", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4", "quote": "be accompanied by a “Commitment to General Review by Architects and Engineers” form"},
      addition: {"when": "general_review_required", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4", "quote": "be accompanied by a “Commitment to General Review by Architects and Engineers” form"},
      secondary_unit: {"when": "general_review_required", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4", "quote": "be accompanied by a “Commitment to General Review by Architects and Engineers” form"},
      demolition: {"when": "engineer_required", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition", "quote": "General Review Commitment Form (PDF) (as required)"},
    },
  },
  {
    id: "owner_undertaking", name: "Owner's Letter of Undertaking", titles: ["letter of undertaking"],
    kinds: {
      new_house: {"when": "general_review_required", "basis": "Vaughan: letter of undertaking, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Owner%2527s%20Letter%20of%20Undertaking%20Form.pdf#page=1", "quote": "that architects and/or professional engineers have been retained for the general review of the subject construction"},
      addition: {"when": "general_review_required", "basis": "Vaughan: letter of undertaking, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Owner%2527s%20Letter%20of%20Undertaking%20Form.pdf#page=1", "quote": "that architects and/or professional engineers have been retained for the general review of the subject construction"},
    },
  },
  {
    id: "survey", name: "Plan of survey", titles: ["plan of survey", "survey", "surveyor s real property report"],
    kinds: {
      new_house: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17", "quote": "Site plans shall reference a current plan of survey, certified by an Ontario Land Surveyor"},
      addition: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17", "quote": "Site plans shall reference a current plan of survey, certified by an Ontario Land Surveyor"},
      deck: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17", "quote": "Site plans shall reference a current plan of survey, certified by an Ontario Land Surveyor"},
      secondary_unit: {"when": "survey_requested", "basis": "By-law 168-2024, page 17", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=17", "quote": "Site plans shall reference a current plan of survey, certified by an Ontario Land Surveyor"},
    },
  },
  {
    id: "alternative_solution", name: "Application for Alternative Solution", titles: ["alternative solution"],
    kinds: {
      new_house: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11", "quote": "Every application for an Alternative Solution proposed to be substituted for an acceptable solution"},
      addition: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11", "quote": "Every application for an Alternative Solution proposed to be substituted for an acceptable solution"},
      deck: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11", "quote": "Every application for an Alternative Solution proposed to be substituted for an acceptable solution"},
      secondary_unit: {"when": "alternative_solution", "basis": "By-law 168-2024, page 11", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=11", "quote": "Every application for an Alternative Solution proposed to be substituted for an acceptable solution"},
    },
  },
  {
    id: "engineered_foundation", name: "Foundation design by a professional engineer", titles: ["underpinning", "foundation design"],
    kinds: {
      new_house: {"when": "underpinning_or_deep_foundation", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0", "quote": "underpinning of a foundation is to be undertaken"},
      addition: {"when": "underpinning_or_deep_foundation", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0", "quote": "underpinning of a foundation is to be undertaken"},
      secondary_unit: {"when": "underpinning_or_deep_foundation", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0", "quote": "underpinning of a foundation is to be undertaken"},
    },
  },
  {
    id: "grading_permit", name: "Grading permit", titles: ["grading permit", "infill grading permit"],
    kinds: {
      new_house: {"when": "always", "basis": "Vaughan: infill construction", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/residential-infill-construction", "quote": "A Grading Permit is required prior to applying for a building permit."},
      addition: {"when": "always", "basis": "Vaughan: grading for additions", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/new-structure-or-addition", "quote": "a Grading Permit must be obtained from the Development Engineering Department before submitting an application for the associated Building Permit"},
      deck: {"when": "lot_grading_required", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Lot grading permit issued/approved by the City of Vaughan, Development Engineering Department - Engineering Permits (if applicable)"},
    },
  },
  {
    id: "sealed_grading_plan", name: "Grading plan sealed by an engineer or surveyor", titles: [],
    kinds: {
      new_house: {"when": "infill_lot", "basis": "Vaughan: grading permit, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Grading%20Permit%20-%20Requirements.pdf#page=2", "quote": "Site grading plan shall be prepared, sealed, and signed by a Professional Engineering or Ontario Land Surveyor."},
      addition: {"when": "addition_over_40m2", "basis": "Vaughan: grading permit, page 2", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Grading%20Permit%20-%20Requirements.pdf#page=2", "quote": "Site grading plan shall be prepared, sealed, and signed by a Professional Engineering or Ontario Land Surveyor."},
    },
  },
  {
    id: "water_connection_confirmation", name: "Confirmation of the municipal water connection", titles: ["water connection"],
    kinds: {
      new_house: {"when": "municipal_water_not_metered", "basis": "By-law 168-2024, page 4", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=4", "quote": "written confirmation from the City of the municipal water connection and City issued water meter"},
    },
  },
  {
    id: "sewer_connection_application", name: "Application for a new sewer connection", titles: ["municipal sewer connection"],
    kinds: {
      new_house: {"when": "new_sewer_connection", "basis": "By-law 130-2022, page 35", "sourceUrl": "https://www.vaughan.ca/sites/default/files/130-2022.pdf#page=35", "quote": "The Owner or Owner’s agent of the Property seeking a new Municipal Sewer Connection shall make an application"},
    },
  },
  {
    id: "record_of_site_condition", name: "Record of Site Condition", titles: ["record of site condition"],
    kinds: {
      new_house: {"when": "change_to_sensitive_use", "basis": "Vaughan: applicable laws form, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Commonly%20Used%20Applicable%20Laws%20Form.pdf#page=1", "quote": "Is a Record of Site Condition (RSC) required to be filed because of a change to more sensitive land use?"},
    },
  },
  {
    id: "certified_model", name: "Certified Model form", titles: ["certified model"],
    kinds: {
      new_house: {"when": "certified_model", "basis": "Vaughan: Certified Model, page 3", "sourceUrl": "https://www.vaughan.ca/sites/default/files/Certified%20Model%20Information%20Form.pdf#page=3", "quote": "In the online submission application please quote previously approved Certified Model alpha numerical #"},
    },
  },
  {
    id: "model_home_agreement", name: "Model home agreement", titles: ["model home agreement"],
    kinds: {
      new_house: {"when": "model_home", "basis": "By-law 168-2024, page 6", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=6", "quote": "a copy of the model home agreement"},
    },
  },
  {
    id: "plan_view", name: "Deck plan with posts, joists, beams and stairs", titles: ["plan view", "deck plan", "deck framing plan"],
    kinds: {
      deck: {"when": "always", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Plan view – including labelling of construction material types, sizes and spacing for posts, floor joists, beams and proposed location of stairs"},
    },
  },
  {
    id: "guard_details", name: "Guard or railing details", titles: ["guard details", "railing details", "guard detail"],
    kinds: {
      deck: {"when": "pre_engineered_guards", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "A copy of the pre-engineered guard or railing details (if applicable)"},
    },
  },
  {
    id: "heritage_approval", name: "Cultural Heritage approval", titles: ["cultural heritage approval", "cultural heritage"],
    kinds: {
      deck: {"when": "heritage_designated", "basis": "Vaughan: decks and porches", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/building-permits-homes/decks-and-porches", "quote": "Approval from City of Vaughan’s Urban Design and Cultural Heritage division (if applicable)"},
      secondary_unit: {"when": "heritage_designated", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Urban Design and Cultural Heritage division"},
      demolition: {"when": "always", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition", "quote": "Approval from the City of Vaughan’s Cultural Heritage division is required before applying for a demolition permit."},
    },
  },
  {
    id: "existing_plans", name: "Existing floor plans", titles: ["existing floor plans", "existing floor plan", "existing basement plan", "existing ground floor plan"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12", "quote": "Existing and demolition floor plans"},
    },
  },
  {
    id: "proposed_plans", name: "Proposed floor plans", titles: ["proposed floor plans", "proposed floor plan", "proposed basement plan", "proposed ground floor plan"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12", "quote": "Floor plans of any floor that has"},
    },
  },
  {
    id: "section", name: "Building section with fire separation", titles: ["building section", "section", "cross section"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12", "quote": "indicate fire and sound separation construction"},
    },
  },
  {
    id: "details", name: "Wall and ceiling details", titles: ["wall and ceiling details", "wall details", "construction details"],
    kinds: {
      secondary_unit: {"when": "always", "basis": "Vaughan: secondary suites guide, page 12", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=12", "quote": "typical walls and ceiling construction"},
    },
  },
  {
    id: "ventilation_summary", name: "Ventilation summary", titles: ["ventilation summary"],
    kinds: {
      secondary_unit: {"when": "as_required_by_city", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "air leakage calculation and summary including"},
    },
  },
  {
    id: "grading_approval", name: "Development Engineering approval of the grading", titles: ["development engineering"],
    kinds: {
      secondary_unit: {"when": "lot_grading_required", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Development Engineering approval (lot grading)"},
    },
  },
  {
    id: "fire_service_notice", name: "Fire and Rescue Service notice", titles: ["fire and rescue service"],
    kinds: {
      secondary_unit: {"when": "existing_suite_fire_notice", "basis": "Vaughan: secondary suites guide, page 13", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2023-03/SecondarySuites%20Information%20GUIDE%20for%20HOMEOWNES-Nov%202022.pdf#page=13", "quote": "Copy of Vaughan Fire and Rescue Service notice"},
    },
  },
  {
    id: "separate_ventilation_form", name: "Residential Mechanical Ventilation Design Summary", titles: ["residential mechanical ventilation design summary"],
    kinds: {
      secondary_unit: {"when": "new_hvac", "basis": "Vaughan: ventilation summary, page 1", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2025-03/Residential%20Mechanical%20Ventilation%20Design%20Summary.pdf#page=1", "quote": "Secondary suite ventilation system requires a separate design"},
    },
  },
  {
    id: "water_service_sizing", name: "Sizing of the water service pipe", titles: ["sizing of water service pipe"],
    kinds: {
      secondary_unit: {"when": "as_required_by_city", "basis": "Vaughan: water service sizing", "sourceUrl": "https://www.vaughan.ca/media/321526/download?inline", "quote": "Sizing of Water Service Pipe for Residential Buildings Containing One or Two Dwelling Units"},
    },
  },
  {
    id: "survey_or_site_plan", name: "Survey or site plan showing the building", titles: ["plan of survey", "survey", "site plan"],
    kinds: {
      demolition: {"when": "always", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition", "quote": "A PDF copy of a survey or a site plan based on a survey identifying the building that will be demolished"},
    },
  },
  {
    id: "engineer_report", name: "Engineer's report on the demolition", titles: ["engineer s report", "demolition report"],
    kinds: {
      demolition: {"when": "engineer_required", "basis": "Vaughan: demolition", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/permit-applications/demolition", "quote": "A PDF copy of a professional engineer’s report and plans detailing the proposed demolition and the method or sequence of demolition (as required)"},
    },
  },
  {
    id: "structural_description", name: "Description of the structure and the demolition method", titles: ["demolition method", "structural description"],
    kinds: {
      demolition: {"when": "engineer_required", "basis": "Ontario Building Code", "sourceUrl": "https://www.ontario.ca/document/2024-building-code-compendium/part-1-general-0", "quote": "shall include descriptions of the structural design characteristics of the building and the method of demolition of the building"},
    },
  },
  {
    id: "heritage_clearance_form", name: "Heritage Clearance form", titles: ["heritage clearance"],
    kinds: {
      demolition: {"when": "always", "basis": "Vaughan: heritage permits", "sourceUrl": "https://www.vaughan.ca/residential/building-and-construction/building-permits/cultural-heritage-preservation/heritage-review-permits-and-clearances", "quote": "Please provide a Heritage Clearance form and one copy of a survey or a site plan clearly identifying the building that will be demolished."},
    },
  },
  {
    id: "heritage_act_evidence", name: "Evidence on the Ontario Heritage Act", titles: ["ontario heritage act"],
    kinds: {
      demolition: {"when": "always", "basis": "By-law 168-2024, page 7", "sourceUrl": "https://www.vaughan.ca/sites/default/files/2024-10/168-2024.pdf#page=7", "quote": "evidence satisfactory to the Chief Building Official that the building that is the subject of the application is not governed by sections"},
    },
  },
  {
    id: "sewer_disconnection", name: "Application to disconnect the sewer", titles: ["disconnect", "sewer disconnection"],
    kinds: {
      demolition: {"when": "municipal_sewer", "basis": "By-law 130-2022, page 36", "sourceUrl": "https://www.vaughan.ca/sites/default/files/130-2022.pdf#page=36", "quote": "Whenever a building or structure on a Property is demolished, any unused Municipal Sewer Connection(s) serving the Property shall be disconnected and capped."},
    },
  },
];
