// Helpers shared by the Company Admin and Mentor portals.
import { asList, getStoredUser } from "./client";
import { applicationsApi, interviewsApi, notificationsApi, opportunitiesApi, platformApi } from "./endpoints";
import { applicationTitle, fmtDate, idOf, initials, num, personName, refName, statusText, studentOf, timeAgo } from "./format";
import { asItem } from "./client";

// The signed-in company admin / mentor's company id (if the profile carries it).
export function myCompanyId() {
  const user = getStoredUser() || {};
  return idOf(user.company) || String(user.companyId?._id || user.companyId || "") || "";
}

const settle = (p, fallback) => p.catch(() => fallback);

// Applicants across all of this company's opportunities, flattened to one list.
export async function loadApplicants(opps) {
  const lists = await Promise.all(
    opps.map(async (opp) => {
      const apps = asList(await settle(opportunitiesApi.applicants(idOf(opp)), []), "applicants", "applications");
      return apps.map((app) => ({ ...app, _opportunity: opp }));
    })
  );
  return lists.flat();
}

export function applicantRow(app, language = "en") {
  const student = studentOf(app) || {};
  const opp = app._opportunity || app.opportunity || app.opportunityId || {};
  const trackId = String(app.trackId?._id || app.trackId || "");
  const track = (opp.tracks || []).find((tr) => idOf(tr) === trackId);
  const name = personName(student, "—");
  return {
    id: idOf(app),
    raw: app,
    initials: initials(name),
    name,
    uni: [student.universityId, student.department, student.gpa !== undefined ? `GPA ${student.gpa}` : ""].filter(Boolean).join(" • "),
    gpa: student.gpa,
    track: track?.title || app.track || "—",
    opportunity: opp.title || applicationTitle(app),
    opportunityId: idOf(opp),
    status: statusText(app.status),
    statusKey: String(app.status || "").toLowerCase(),
    date: fmtDate(app.submittedAt || app.createdAt, language),
    rating: app.rating,
    examScore: app.examScore ?? app.exam?.score,
    notes: app.notes || [],
  };
}

export async function loadCompanyOverview(language = "en") {
  const companyId = myCompanyId();
  const [kpis, opps, interviews, notifications, monitor] = await Promise.all([
    settle(platformApi.kpis(companyId || undefined), {}),
    settle(opportunitiesApi.list(), []),
    settle(interviewsApi.list(), []),
    settle(notificationsApi.list(), []),
    settle(applicationsApi.admissionsMonitor(), {}),
  ]);
  const oppList = asList(opps, "opportunities");
  const applicants = (await loadApplicants(oppList)).map((a) => applicantRow(a, language));
  const interviewList = asList(interviews, "interviews");
  const k = asItem(kpis, "kpis") || {};
  const active = oppList.filter((o) => /(published|active|open|approved)/.test(String(o.status).toLowerCase()));
  const seats = oppList.reduce((sum, o) => sum + (o.tracks || []).reduce((s, tr) => s + num(tr.seats), 0), 0);
  const pendingInterviews = interviewList.filter((i) => /(scheduled|pending|requested)/.test(String(i.status).toLowerCase()));
  const nextInterview = pendingInterviews.map((i) => new Date(i.scheduledAt)).filter((d) => d > new Date()).sort((a, b) => a - b)[0];
  const notes = asList(notifications, "notifications");
  return {
    kpis: [
      { label: "Active opportunities", value: String(active.length), sub: `${oppList.length} total`, foot: `Capacity: ${seats} seats`, right: "" },
      { label: "Total applicants", value: String(applicants.length), sub: `${applicants.filter((a) => /(submitted|pending|review)/.test(a.statusKey)).length} awaiting screening`, foot: "", right: "" },
      { label: "Active placements", value: String(num(k.activePlacements ?? k.placements?.active)), sub: "", foot: "", right: "" },
      { label: "Pending interviews", value: String(pendingInterviews.length), alert: pendingInterviews.length ? "!Action Required" : "", sub: "", foot: nextInterview ? `Earliest: ${fmtDate(nextInterview, language, true)}` : "", right: "" },
    ],
    applicants: applicants.slice(0, 8),
    totalApplicants: applicants.length,
    alerts: notes.filter((n) => !(n.read ?? n.isRead)).slice(0, 3).map((n) => ({ tone: "blue", title: n.title || statusText(n.type), body: n.body || n.message || "", action: "", id: idOf(n) })),
    activity: notes.slice(0, 5).map((n) => ({ text: n.body || n.message || n.title, time: timeAgo(n.createdAt, language) })),
    monitor: asItem(monitor, "monitor") || {},
    opportunities: oppList,
    companyName: refName(getStoredUser()?.company, ""),
  };
}
