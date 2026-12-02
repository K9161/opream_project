// API: بيانات عرض تجريبية؛ استبدلها بنتيجة GET ملخص لوحة تحكم الكلية للموسم المحدد.
export const DASHBOARD = {
  stats: {
    totalStudents: 1482, eligibleStudents: 320, companies: 86, activeSeasons: 2,
    opportunities: 18, applications: 496, pendingPlacements: 8, activePlacements: 144,
  },
  placement: [
    { label: "Eligible", value: 320, color: "#0058be" },
    { label: "Applied", value: 284, color: "#4585d6" },
    { label: "Placed", value: 144, color: "#008a7c" },
    { label: "Not yet placed", value: 176, color: "#94a8c4" },
  ],
  applications: [
    { label: "Submitted", value: 144, color: "#0058be" },
    { label: "Under review", value: 128, color: "#6a93dc" },
    { label: "Accepted", value: 144, color: "#008a7c" },
    { label: "Rejected", value: 80, color: "#f2938a" },
  ],
  performance: [
    { label: "Attendance rate", value: 96, color: "bg-ca-teal" },
    { label: "Task completion", value: 89, color: "bg-ca-blue" },
    { label: "Pass rate", value: 94, color: "bg-ca-teal" },
    { label: "Completion rate", value: 68, color: "bg-ca-blue" },
  ],
  season: {
    name: "Extended 2026 · 01 Apr–30 Sep", week: 13, weeks: 26,
    stages: [
      { label: "Published", status: "Complete", state: "done" },
      { label: "Applications & placements", status: "Complete", state: "done" },
      { label: "Training", status: "Current", state: "current" },
      { label: "Results approval", status: "September", state: "next" },
    ],
  },
  activity: [
    { id: 1, activity: "192 students imported", entity: "Students", by: "Dr. Hisham", time: "30 Jun · 10:42", status: "Completed", tone: "green" },
    { id: 2, activity: "Company contract updated", entity: "Elm · CTR-0184", by: "College Admin", time: "30 Jun · 10:15", status: "Updated", tone: "green" },
    { id: 3, activity: "Season published", entity: "Winter 2026", by: "College Admin", time: "30 Jun · 09:50", status: "Published", tone: "green" },
    { id: 4, activity: "Placement approved", entity: "ID 20221136", by: "Dr. Hisham", time: "30 Jun · 09:12", status: "Approved", tone: "green" },
    { id: 5, activity: "Results submitted", entity: "Spring cohort", by: "Company Admin", time: "30 Jun · 08:48", status: "In review", tone: "amber" },
  ],
};
