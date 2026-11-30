// API: استبدل هذه البيانات التجريبية بـ GET الشركات الشريكة، والملخص من endpoint الإحصاءات.
export const COMPANY_SUMMARY = { seats: 215, seatsTrend: "+14.2%", occupied: 168, compliance: "94.8%", audits: 3 };

export const COMPANIES = [
  { id: 1, name: "Apex Cloud Solutions", ref: "CCIS-MoU-940", sector: "Cloud & Hyperscale Infrastructure", tag: "Tier-1 Strategic", icon: "cloud", status: "Active", seats: 25, seatsNote: "Spring 2025 Allocation", placed: 19 },
  { id: 2, name: "Lean Technologies", ref: "CCIS-MoU-988", sector: "Fintech & Open Financial Data", tag: "Annual Renewal", icon: "bank", status: "Under Review", seats: 15, seatsNote: "Proposed Contract Term", placed: 0 },
  { id: 3, name: "STC Solutions", ref: "CCIS-MoU-812", sector: "Telecommunications & Digital Solutions", tag: "Multi-Year", icon: "telecom", status: "Active", seats: 40, seatsNote: "Expanded Cohort Quota", placed: 38 },
  { id: 4, name: "Elm Information Security", ref: "CCIS-MoU-775", sector: "Cybersecurity & Cryptography", tag: "Government Affiliated", icon: "shield", status: "Active", seats: 30, seatsNote: "Defensive Cyber Track", placed: 27 },
  { id: 5, name: "Aramco Digital", ref: "CCIS-MoU-902", sector: "AI & Industrial Cloud", tag: "National Flagship Partner", icon: "network", status: "Active", seats: 50, seatsNote: "Industrial Tech Fellowship", placed: 46 },
  { id: 6, name: "Quantum Analytics Labs", ref: "DRAFT-104", sector: "Data Engineering", tag: "Preliminary Intake Form", icon: "chart", status: "Draft", seats: 12, seatsNote: "Uncommitted Draft", placed: 0 },
  { id: 7, name: "CyberVault Middle East", ref: "CCIS-MoU-634", sector: "Managed Security", tag: "Suspended for Mentor Reassignment", icon: "lock", status: "Suspended", seats: 20, seatsNote: "Frozen Agreement", placed: 14 },
  { id: 8, name: "Sahara Systems Global", ref: "CCIS-MoU-421", sector: "Enterprise Systems", tag: "Terminated for Non-Compliance with Academic Mentor Standards", icon: "ban", status: "Terminated", seats: 0, seatsNote: "Nullified MoU", placed: 0 },
];

export const COMPANY_STATUSES = ["Active", "Under Review", "Draft", "Suspended", "Terminated"];
