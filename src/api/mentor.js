// Data for the Mentor portal: my placements (interns), today's sessions, attendance and reports.
import { asItem, asList } from "./client";
import { placementsApi, sessionsApi } from "./endpoints";
import { fmtDate, fmtTime, idOf, initials, num, personName, statusKey, statusText, studentOf } from "./format";

const settle = (p, fallback) => p.catch(() => fallback);

export function internOf(placement) {
  const student = studentOf(placement) || {};
  const name = personName(student, "—");
  return {
    placementId: idOf(placement),
    studentId: idOf(student) || String(placement.studentId || ""),
    name,
    initials: initials(name),
    universityId: student.universityId || "",
    uni: student.department || "",
    track: typeof placement.track === "string" ? placement.track : placement.track?.title || "—",
  };
}

export async function loadMentorPlacements() {
  const list = asList(await placementsApi.list(), "placements");
  return list.filter((p) => !/(cancel|reject|terminat)/.test(statusKey(p.status)));
}

export async function loadMentorDashboard(language = "en") {
  const placements = await loadMentorPlacements();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const [sessionsRaw, perPlacement] = await Promise.all([
    settle(sessionsApi.list({ from: start.toISOString(), to: end.toISOString() }), []),
    Promise.all(placements.map(async (p) => {
      const [attendance, reports] = await Promise.all([
        settle(placementsApi.attendance(idOf(p)), []),
        settle(placementsApi.reports(idOf(p)), []),
      ]);
      return { p, attendance: asList(attendance, "attendance", "records"), reports: asList(reports, "reports") };
    })),
  ]);
  const now = new Date();
  const sessions = asList(sessionsRaw, "sessions")
    .map((s) => {
      const st = new Date(s.startTime);
      const en = new Date(s.endTime || s.startTime);
      const status = /cancel/.test(statusKey(s.status)) ? "Cancelled" : st <= now && en >= now ? "In Progress" : en < now ? "Completed" : "Upcoming";
      return {
        id: idOf(s),
        raw: s,
        time: fmtTime(st, language),
        title: s.title || "Session",
        status,
        detail: `${fmtTime(st, language)} – ${fmtTime(en, language)}`,
        action: status === "In Progress" ? (language === "ar" ? "تسجيل الحضور" : "Take Attendance") : language === "ar" ? "التفاصيل" : "Details",
      };
    })
    .sort((a, b) => new Date(a.raw.startTime) - new Date(b.raw.startTime));

  const live = sessions.find((s) => s.status === "In Progress") || sessions.find((s) => s.status === "Completed") || sessions[0];
  let ledger = [];
  if (live) {
    const roster = asList(await settle(sessionsApi.roster(live.id), []), "attendance", "roster", "records");
    ledger = roster.map((r) => {
      const intern = internOf({ student: r.student || r.studentId });
      return {
        ...intern,
        id: intern.universityId,
        studentRef: intern.studentId,
        attendanceId: idOf(r),
        checkIn: r.checkInAt ? fmtTime(r.checkInAt, language) : "—",
        checkOut: r.checkOutAt ? fmtTime(r.checkOutAt, language) : "—",
        status: statusText(r.status || "absent"),
        geofence: r.distance !== undefined ? `${Math.round(r.distance)}m` : r.withinGeofence === false ? "Outside geofence" : r.checkInAt ? "Verified" : "No check-in",
      };
    });
  }

  const atRisk = perPlacement
    .map(({ p, attendance }) => {
      const present = attendance.filter((a) => /(present|late|excused)/.test(statusKey(a.status))).length;
      const rate = attendance.length ? Math.round((present / attendance.length) * 100) : 100;
      return { p, rate };
    })
    .filter((x) => x.rate < 75 || x.p.atRisk)
    .map(({ p, rate }) => ({
      ...internOf(p),
      id: internOf(p).universityId,
      level: rate < 60 ? "Critical" : "Warning",
      attendance: `${rate}% attendance`,
      status: statusText(p.status),
      deficit: `${rate - 75}%`,
      rate,
    }));

  const pendingReports = perPlacement.flatMap(({ reports }) => reports.filter((r) => /(pending|submitted)/.test(statusKey(r.status || "pending"))));
  const today = new Date().toDateString();
  return {
    placements,
    sessions,
    live,
    ledger,
    atRisk,
    pendingReports: pendingReports.length,
    reportsDueToday: pendingReports.filter((r) => new Date(r.date || r.createdAt).toDateString() === today).length,
    dateLabel: fmtDate(new Date(), language),
  };
}

// Everything needed by the Reports Review screen.
export async function loadMentorReports(language = "en") {
  const placements = await loadMentorPlacements();
  const rows = await Promise.all(placements.map(async (p) => {
    const reports = asList(await settle(placementsApi.reports(idOf(p)), []), "reports");
    const intern = internOf(p);
    return reports.map((r) => {
      const date = r.date || r.createdAt;
      const submitted = new Date(r.createdAt || r.submittedAt || date);
      const late = date && submitted - new Date(date) > 24 * 3600000;
      return {
        ...intern,
        reportId: idOf(r),
        id: intern.universityId,
        date: fmtDate(date, language),
        sub: fmtTime(submitted, language),
        timing: late ? "LATE" : "ON-TIME",
        status: normReportStatus(r.status),
        summary: r.summary || "",
        hours: num(r.hoursWorked),
        feedback: r.feedback || "",
      };
    });
  }));
  return rows.flat().sort((a, b) => (a.status === "Pending Review" ? -1 : 1) - (b.status === "Pending Review" ? -1 : 1));
}

function normReportStatus(status) {
  const s = statusKey(status || "pending");
  if (/(accept|approv)/.test(s)) return "Approved";
  if (/(return|reject|revis)/.test(s)) return "Returned";
  return "Pending Review";
}

export { asItem };
