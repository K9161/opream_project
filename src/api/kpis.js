// Normalizes GET /api/kpis into the dashboard shape used by the College Admin and Company dashboards.
import { asItem } from "./client";
import { num, statusText } from "./format";

const pick = (obj, ...keys) => {
  for (const key of keys) {
    const value = key.split(".").reduce((acc, part) => (acc == null ? acc : acc[part]), obj);
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
};

const PALETTE = ["#1d4ed8", "#8aa4d4", "#0f8b83", "#df6b62", "#f59e0b", "#7c3aed", "#94a3b8"];

function toEntries(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => [item.label || item.status || item._id || item.name, num(item.value ?? item.count)]);
  }
  if (typeof value === "object") return Object.entries(value).map(([key, count]) => [key, num(count)]);
  return [];
}

export function kpiView(raw) {
  const k = asItem(raw, "kpis") || {};
  const totalStudents = num(pick(k, "totalStudents", "students.total", "students"));
  const eligibleStudents = num(pick(k, "eligibleStudents", "students.eligible"));
  const activePlacements = num(pick(k, "activePlacements", "placements.active"));
  const totalApplications = num(pick(k, "totalApplications", "applications.total"));
  const applied = num(pick(k, "appliedStudents", "students.applied"), totalApplications);
  const max = Math.max(totalStudents, eligibleStudents, applied, 1);
  const byStatus = toEntries(pick(k, "applicationStatuses", "applicationsByStatus", "applications.byStatus"));
  const rate = (v) => Math.round(num(v) <= 1 && num(v) > 0 ? num(v) * 100 : num(v));
  return {
    totalStudents,
    eligibleStudents,
    registeredCompanies: num(pick(k, "registeredCompanies", "companies.total", "companies")),
    activeSeasons: num(pick(k, "activeSeasons", "seasons.active")),
    publishedOpportunities: num(pick(k, "publishedOpportunities", "opportunities.published", "opportunities.total")),
    totalApplications,
    pendingApprovals: num(pick(k, "pendingApprovals", "placements.pending")),
    activePlacements,
    raw: k,
    placementOverview: [
      { label: "Eligible", value: eligibleStudents, max, color: "#0b4fc4" },
      { label: "Applied", value: applied, max, color: "#4d7fd3" },
      { label: "Placed", value: activePlacements, max, color: "#0f8b83" },
      { label: "Not yet placed", value: Math.max(0, eligibleStudents - activePlacements), max, color: "#94a3b8" },
    ],
    applicationStatuses: byStatus.map(([label, value], i) => ({ label: statusText(label), value, color: PALETTE[i % PALETTE.length] })),
    trainingPerformance: [
      { label: "Attendance rate", value: rate(pick(k, "attendanceRate", "training.attendanceRate")) },
      { label: "Task completion", value: rate(pick(k, "taskCompletionRate", "training.taskCompletion")) },
      { label: "Pass rate", value: rate(pick(k, "passRate", "training.passRate")) },
      { label: "Completion rate", value: rate(pick(k, "completionRate", "training.completionRate")) },
    ],
  };
}
