import type { AssetType, Priority, ReportStatus, RiskLevel, Severity, WorkOrderStatus } from '@prisma/client';
import type { Answers, PermitKind } from '../permits/building';
import type { Values } from '../permits/permit-check';

/** Sample records of the fictional City of Meridian. */
export const ASSETS: [string, AssetType, string, string, string, number, RiskLevel, number, number][] = [
  ['WTR-2207', 'WATER_MAIN', 'Trunk main MX-118', 'Riverside', 'Water Authority', 41, 'CRITICAL', 47.6097, -122.3331],
  ['BRG-0072', 'BRIDGE', 'Cedar St bridge', 'Cedar Crossing', 'Public Works', 58, 'ELEVATED', 47.6205, -122.3493],
  ['RD-1190', 'ROAD_SEGMENT', 'Vine St (4th to 9th)', 'Old Town', 'Public Works', 62, 'WATCH', 47.6152, -122.3447],
  ['SIG-3390', 'TRAFFIC_SIGNAL', 'Vine & Harbor controller', 'Old Town', 'Transportation', 70, 'WATCH', 47.6138, -122.3458],
  ['PMP-014', 'PUMP_STATION', 'Westbank storm pump', 'Westbank', 'Public Works', 66, 'WATCH', 47.5921, -122.3634],
  ['HYD-882', 'HYDRANT', 'Hydrant cluster 88', 'Northgate', 'Fire & Rescue', 88, 'OK', 47.6338, -122.3215],
  ['LGT-455', 'STREETLIGHT', 'Birch Ave run', 'Northgate', 'Utilities', 74, 'OK', 47.6311, -122.3262],
  ['BLD-007', 'PUBLIC_BUILDING', 'Harbor community center', 'Harbor', 'Facilities', 79, 'OK', 47.6019, -122.3405],
];

export const REPORTS: {
  category: string; severity: Severity; location: string; description: string;
  department?: string; status: ReportStatus; hoursAgo: number;
}[] = [
  { category: 'Flooding', severity: 'HIGH', location: 'Marsh Rd & 9th Ave', description: 'Water stands over the curb after rain, the drain looks blocked.', status: 'NEW', hoursAgo: 5 },
  { category: 'Illegal dumping', severity: 'MEDIUM', location: 'Dock Rd, behind the boat ramp', description: 'Mattresses and paint cans left by the fence.', status: 'NEW', hoursAgo: 20 },
  { category: 'Pothole', severity: 'MEDIUM', location: 'Vine St at 6th', description: 'Deep pothole in the right lane.', department: 'Public Works', status: 'ASSIGNED', hoursAgo: 46 },
  { category: 'Streetlight out', severity: 'LOW', location: '40 Birch Ave', description: 'Two lights in a row are out.', department: 'Utilities', status: 'ASSIGNED', hoursAgo: 70 },
];

export const WORK_ORDERS: {
  title: string; department: string; priority: Priority; status: WorkOrderStatus;
  assignee: string | null; source: string; asset?: string; report?: string; dueInDays?: number;
}[] = [
  { title: 'Inspect trunk main MX-118', department: 'Water Authority', priority: 'CRITICAL', status: 'IN_PROGRESS', assignee: 'Water crew 1', source: 'Asset WTR-2207', asset: 'WTR-2207', dueInDays: 1 },
  { title: 'Cedar St bridge inspection', department: 'Public Works', priority: 'HIGH', status: 'SCHEDULED', assignee: 'Bridge inspector', source: 'Asset BRG-0072', asset: 'BRG-0072', dueInDays: 5 },
  { title: 'Pothole: Vine St at 6th', department: 'Public Works', priority: 'MEDIUM', status: 'ASSIGNED', assignee: null, source: 'Resident report', report: 'Pothole' },
  { title: 'Streetlight out: 40 Birch Ave', department: 'Utilities', priority: 'LOW', status: 'ASSIGNED', assignee: null, source: 'Resident report', report: 'Streetlight out' },
];

const ALL = ['D-01', 'D-02', 'D-03', 'D-04', 'D-05', 'D-06', 'D-07', 'D-08'];
export const PERMITS: {
  applicantName: string; address: string; proposal: string; documents: string[];
  measurements: Values; hoursAgo: number; kind?: PermitKind; answers?: Answers;
}[] = [
  {
    applicantName: 'Sample applicant A', address: '14 Example Crescent', hoursAgo: 27,
    proposal: 'One-storey rear addition to a single detached dwelling. The addition leaves 4.8 m to the rear lot line.',
    documents: ALL.filter((d) => d !== 'D-07'),
    measurements: { rearYardM: 4.8, sideYardM: 1.25, lotCoveragePct: 43.9, heightM: 8.6, parkingSpaces: 2 },
  },
  {
    applicantName: 'Sample applicant B', address: '3 Placeholder Court', hoursAgo: 52,
    proposal: 'Second-storey addition over the existing garage of a single detached dwelling. Building height becomes 9.9 m.',
    documents: ALL,
    measurements: { rearYardM: 7.4, sideYardM: 1.5, lotCoveragePct: 38, heightM: 9.9, parkingSpaces: 2, frontLandscapePct: 55 },
  },
  {
    kind: 'deck', applicantName: 'Sample applicant C', address: '22 Sample Lane', hoursAgo: 8,
    proposal: 'Wooden deck at the back of a detached house, 3.6 m by 5 m, 0.9 m above the ground.',
    answers: { agent: 'no', professional: 'no', trees: 'no', conservation: 'unsure', heritage: 'no', variance: 'no', guards: 'no' },
    documents: ['application_form', 'applicable_laws_form', 'site_plan', 'foundation_plan', 'elevations', 'plan_view', 'schedule_1'],
    measurements: {},
  },
];

/** Same list as the Capital & Grants concept screen (PROJECTS in the web repository, lib/data.ts). */
export const PROJECTS = [
  { title: 'Riverside trunk main replacement', cost: 2400000, urgency: 'Immediate', status: 'Identified', grantProgram: 'Water resilience grant', grantMatch: '80%' },
  { title: 'NE Ridge wildfire buffer and sensors', cost: 3100000, urgency: 'High', status: 'Identified', grantProgram: 'Hazard mitigation grant', grantMatch: '75%' },
  { title: 'Cedar St bridge rehabilitation', cost: 4800000, urgency: 'High', status: 'Identified', grantProgram: 'Bridge rehabilitation grant', grantMatch: '80%' },
  { title: 'Lead service-line replacement, Westbank', cost: 5600000, urgency: 'High', status: 'Identified', grantProgram: 'Drinking water grant', grantMatch: '90%' },
  { title: 'Signal modernization, Old Town', cost: 1900000, urgency: 'Medium', status: 'Identified', grantProgram: 'Congestion and air quality grant', grantMatch: '70%' },
  { title: 'School-zone air monitoring', cost: 700000, urgency: 'Medium', status: 'Identified', grantProgram: 'Community air grant', grantMatch: '100%' },
];

export const ALERTS: { severity: Severity; category: string; title: string; location: string; department: string }[] = [
  { severity: 'CRITICAL', category: 'Water', title: 'Trunk main MX-118 in poor condition', location: 'Riverside', department: 'Water Authority' },
  { severity: 'HIGH', category: 'Bridge', title: 'Cedar St bridge inspection due', location: 'Cedar Crossing', department: 'Public Works' },
];
