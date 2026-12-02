// Loads the signed-in student's placement and everything hanging off it, then reshapes it
// into the objects the student training screens already render (TRAINING, SCHEDULE, TASKS, RESULTS).
import { asItem, asList } from "./client";
import { placementsApi, sessionsApi, tasksApi } from "./endpoints";
import { companyOf, fmtDate, fmtTime, idOf, initials, num, personName, refName, statusKey, statusText } from "./format";

function pickPlacement(list) {
  const rank = (p) => {
    const s = statusKey(p.status);
    if (/(active|in_progress|ongoing)/.test(s)) return 0;
    if (/(approved|confirmed)/.test(s)) return 1;
    if (/(pending)/.test(s)) return 2;
    if (/(completed|finished)/.test(s)) return 3;
    return 4;
  };
  return [...list].sort((a, b) => rank(a) - rank(b))[0] || null;
}

const settle = (promise, fallback) => promise.catch(() => fallback);

export async function loadStudentTraining() {
  const list = asList(await placementsApi.list(), "placements");
  const first = pickPlacement(list);
  if (!first) return { placement: null, attendance: [], tasks: [], reports: [], sessions: [], submissions: {} };
  const id = idOf(first);
  const [detail, attendance, tasks, reports, sessions] = await Promise.all([
    settle(placementsApi.get(id), first),
    settle(placementsApi.attendance(id), []),
    settle(placementsApi.tasks(id), []),
    settle(placementsApi.reports(id), []),
    settle(sessionsApi.list({ placementId: id }), []),
  ]);
  const taskList = asList(tasks, "tasks");
  // A student's own submissions per task (used for status + grade).
  const submissionEntries = await Promise.all(
    taskList.map(async (task) => [idOf(task), asList(await settle(tasksApi.submissions(idOf(task)), []), "submissions")])
  );
  return {
    placement: { ...first, ...(asItem(detail, "placement") || {}) },
    attendance: asList(attendance, "attendance", "records"),
    attendanceSummary: !Array.isArray(attendance) ? asItem(attendance, "summary") : null,
    tasks: taskList,
    reports: asList(reports, "reports"),
    sessions: asList(sessions, "sessions"),
    submissions: Object.fromEntries(submissionEntries),
  };
}

// ---------- attendance ----------

export function attendanceStats(bundle) {
  const records = bundle.attendance || [];
  const summary = bundle.attendanceSummary || {};
  const present = records.filter((r) => /(present|late|excused|checked)/.test(statusKey(r.status))).length;
  const total = num(summary.total ?? summary.totalSessions, records.length);
  const attended = num(summary.present ?? summary.attended, present);
  const rate = num(summary.rate ?? summary.percentage, total ? Math.round((attended / total) * 1000) / 10 : 0);
  return { rate, attended, total };
}

// ---------- tasks ----------

export function taskRows(bundle, language = "en") {
  return (bundle.tasks || []).map((task, index) => {
    const id = idOf(task);
    const subs = bundle.submissions?.[id] || [];
    const latest = subs[subs.length - 1] || task.submission || task.mySubmission || null;
    const graded = latest && (latest.score !== undefined && latest.score !== null);
    const due = task.dueDate ? new Date(task.dueDate) : null;
    const daysLeft = due ? Math.ceil((due - Date.now()) / 86400000) : null;
    const status = graded ? "Graded" : latest ? "Submitted" : "Pending";
    return {
      id,
      number: index + 1,
      title: task.title || `Task ${index + 1}`,
      desc: task.description || "",
      due: fmtDate(task.dueDate, language),
      dueRaw: task.dueDate,
      dueNote: status === "Graded"
        ? (language === "ar" ? "تم التقييم" : "Evaluated")
        : status === "Submitted"
          ? (language === "ar" ? "تم التسليم" : "Submitted")
          : daysLeft === null ? "" : daysLeft >= 0
            ? (language === "ar" ? `خلال ${daysLeft} أيام` : `In ${daysLeft} days`)
            : (language === "ar" ? "متأخرة" : "Overdue days"),
      deadline: due ? `(${fmtTime(task.dueDate, language)})` : "",
      hoursLeft: due ? Math.max(0, Math.round((due - Date.now()) / 3600000)) : null,
      weight: task.weight !== undefined ? `${task.weight}%` : "—",
      maxScore: num(task.maxScore, 100),
      status,
      grade: graded ? num(latest.score) : null,
      feedback: latest?.feedback || "",
      urgent: status === "Pending" && daysLeft !== null && daysLeft >= 0 && daysLeft <= 2,
      allowLate: task.allowLateSubmission,
    };
  });
}

// ---------- placement overview (My Training) ----------

export function trainingView(bundle, language = "en") {
  const p = bundle.placement || {};
  const company = companyOf(p) || p.company || {};
  const mentor = p.mentor || p.mentorId || {};
  const branch = p.branch || p.branchId || {};
  const stats = attendanceStats(bundle);
  const tasks = taskRows(bundle, language);
  const evaluation = p.evaluation || p.evaluationId || {};
  const start = p.startDate || p.season?.startDate;
  const end = p.endDate || p.season?.endDate;
  const weeks = start && end ? Math.max(1, Math.round((new Date(end) - new Date(start)) / (7 * 86400000))) : null;
  const latestReview = [...(bundle.reports || [])].reverse().find((r) => r.feedback);
  return {
    id: idOf(p),
    status: p.status,
    cid: p.code || p.reference || idOf(p),
    company: refName(company, "—"),
    companyTag: statusText(p.status),
    companySub: refName(p.opportunity || p.opportunityId, ""),
    mentor: { name: personName(mentor, "—"), role: mentor.title || mentor.jobTitle || "" },
    dean: { name: personName(p.collegeSupervisor || p.approvedBy, "—"), role: "" },
    track: typeof p.track === "string" ? p.track : refName(p.track, "—"),
    term: `${fmtDate(start, language)} – ${fmtDate(end, language)}`,
    duration: weeks ? (language === "ar" ? `${weeks} أسبوع` : `${weeks} Weeks`) : "",
    mode: p.mode || p.workMode || "—",
    modeDetail: refName(branch, ""),
    attendance: stats.rate,
    daysLogged: stats.attended,
    daysTotal: stats.total,
    minAttendance: 75,
    modules: tasks.map((task) => ({
      title: task.title,
      desc: task.desc,
      evaluator: task.feedback,
      due: task.status === "Pending" ? `${language === "ar" ? "الاستحقاق" : "Due"}: ${task.due}` : "",
      progress: task.status === "Graded" ? 100 : task.status === "Submitted" ? 75 : 0,
      status: task.status === "Graded" ? "Completed" : task.status === "Submitted" ? "In Progress" : "Upcoming",
    })),
    completedCount: tasks.filter((task) => task.status === "Graded").length,
    feedback: {
      score: evaluation.finalScore !== undefined ? (num(evaluation.finalScore) / 20).toFixed(1) : "—",
      note: latestReview?.feedback || evaluation.notes || "—",
      author: personName(mentor, ""),
      date: fmtDate(latestReview?.reviewedAt || latestReview?.updatedAt, language),
      indices: [
        { label: language === "ar" ? "متوسط درجات المهام" : "Task average", value: Math.round(avg(tasks.filter((x) => x.grade !== null).map((x) => (x.grade / x.maxScore) * 100))) },
        { label: language === "ar" ? "الحضور" : "Attendance", value: Math.round(stats.rate) },
        { label: language === "ar" ? "التقارير المقبولة" : "Reports accepted", value: pct((bundle.reports || []).filter((r) => /(accept|approved)/.test(statusKey(r.status))).length, (bundle.reports || []).length) },
      ],
    },
    geofence: {
      radius: branch.geofenceRadius ? `${branch.geofenceRadius}m` : "—",
      address: branch.address || (branch.latitude ? `${branch.latitude}, ${branch.longitude}` : "—"),
      label: refName(branch, refName(company, "—")),
    },
    mentorId: idOf(mentor),
  };
}

function avg(values) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function pct(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

// ---------- schedule (My Schedule) ----------

const DAY_LABELS = { en: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], ar: ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"] };

export function weekStart(offset = 0) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - date.getDay() + offset * 7);
  return date;
}

export function scheduleView(bundle, offset = 0, language = "en") {
  const lang = language === "ar" ? "ar" : "en";
  const start = weekStart(offset);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const today = new Date();
  const sessions = (bundle.sessions || []).map((s) => {
    const startTime = new Date(s.startTime || s.start);
    const endTime = new Date(s.endTime || s.end || startTime);
    const live = startTime <= today && endTime >= today && !/(cancel)/.test(statusKey(s.status));
    return {
      id: idOf(s),
      raw: s,
      startTime,
      endTime,
      day: startTime.getDay(),
      start: startTime.getHours(),
      title: s.title || "Session",
      status: /(cancel)/.test(statusKey(s.status)) ? "Cancelled" : live ? "Live" : endTime < today ? "Completed" : "",
      kind: live ? "live" : "lab",
    };
  });
  const inWeek = sessions.filter((s) => s.startTime >= start && s.startTime < end);
  const stats = attendanceStats(bundle);
  const hours = inWeek
    .filter((s) => s.status === "Completed" || s.status === "Live")
    .reduce((sum, s) => sum + Math.max(0, (s.endTime - s.startTime) / 3600000), 0);
  const hoursMax = inWeek.reduce((sum, s) => sum + Math.max(0, (s.endTime - s.startTime) / 3600000), 0);
  const tasks = taskRows(bundle, language).filter((t) => t.status === "Pending" && t.dueRaw && new Date(t.dueRaw) >= today && new Date(t.dueRaw) < end);
  const todays = sessions
    .filter((s) => s.startTime.toDateString() === today.toDateString())
    .sort((a, b) => a.startTime - b.startTime);
  const placement = bundle.placement || {};
  const mentor = placement.mentor || placement.mentorId;
  const seasonStart = placement.startDate || placement.season?.startDate;
  return {
    range: `${fmtDate(start, language)} – ${fmtDate(new Date(end - 86400000), language)}`,
    week: seasonStart ? Math.max(1, Math.ceil((start - new Date(seasonStart)) / (7 * 86400000)) + 1) : offset + 1,
    attendance: stats.rate,
    hours: Math.round(hours * 10) / 10,
    hoursMax: Math.round(hoursMax * 10) / 10 || 0,
    deadlines: tasks.length,
    deadlineTitle: tasks[0]?.title || "—",
    todayIndex: offset === 0 ? today.getDay() : -1,
    days: DAY_LABELS[lang].map((label, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return { label, date: d.getDate() };
    }),
    sessions: inWeek,
    live: sessions.find((s) => s.status === "Live") || null,
    agenda: todays.map((s) => ({
      id: s.id,
      when: s.status === "Live" ? "LIVE" : s.status === "Completed" ? (language === "ar" ? "انتهت" : "Done") : fmtTime(s.startTime, language),
      time: `${fmtTime(s.startTime, language)} – ${fmtTime(s.endTime, language)}`,
      title: s.title,
      place: refName(s.raw.branch || s.raw.branchId, ""),
      mentor: mentor ? personName(mentor) : "",
      tag: statusText(s.raw.status || "scheduled"),
    })),
    supervisors: mentor ? [{ initials: initials(personName(mentor)), name: personName(mentor), role: language === "ar" ? "المشرف المؤسسي" : "Corporate mentor" }] : [],
    branch: placement.branch || placement.branchId || null,
  };
}

// ---------- results (My Results) ----------

export function resultsView(bundle, user, language = "en") {
  const p = bundle.placement || {};
  const evaluation = p.evaluation || p.evaluationId || {};
  const certificate = p.certificate || p.certificateId || {};
  const tasks = taskRows(bundle, language).filter((t) => t.grade !== null);
  const stats = attendanceStats(bundle);
  const score = num(evaluation.finalScore ?? evaluation.score ?? evaluation.total, NaN);
  const hasScore = Number.isFinite(score);
  const passed = evaluation.passed ?? (hasScore ? score >= 60 : null);
  const components = evaluation.components || evaluation.breakdown || null;
  const componentList = Array.isArray(components)
    ? components.map((c) => ({
        title: c.name || c.title || "—",
        weight: c.weight !== undefined ? `Weight: ${c.weight}%` : "",
        score: num(c.score).toFixed(1),
        max: num(c.max ?? c.weight, 100),
        normalized: Math.round((num(c.score) / num(c.max ?? c.weight, 100)) * 100),
        desc: c.description || "",
      }))
    : [
        {
          title: language === "ar" ? "المهام والتكليفات" : "Tasks & Operational Assignments",
          weight: `${tasks.length} ${language === "ar" ? "مهام مقيمة" : "tasks graded"}`,
          score: avg(tasks.map((x) => (x.grade / x.maxScore) * 100)).toFixed(1),
          max: 100,
          normalized: Math.round(avg(tasks.map((x) => (x.grade / x.maxScore) * 100))),
          desc: "",
          tasks: tasks.map((x) => Math.round((x.grade / x.maxScore) * 100)),
        },
        {
          title: language === "ar" ? "التقارير اليومية والحضور" : "Daily Reports & Attendance Compliance",
          weight: "",
          score: stats.rate.toFixed(1),
          max: 100,
          normalized: Math.round(stats.rate),
          desc: "",
          logs: `${(bundle.reports || []).length} ${language === "ar" ? "تقارير" : "logs"}`,
          attendance: `${stats.rate}% (Req: ≥ 75%)`,
        },
      ];
  return {
    available: hasScore,
    approved: /(approved|final)/.test(statusKey(evaluation.status)),
    evaluationId: idOf(evaluation),
    certificateId: idOf(certificate),
    number: certificate.number || certificate.certificateNumber || "—",
    name: personName(user, "—"),
    track: typeof p.track === "string" ? p.track : refName(p.track, "—"),
    issued: fmtDate(certificate.issuedAt, language),
    code: refName(p.opportunity || p.opportunityId, "—"),
    cohort: refName(p.season || p.seasonId, "—"),
    university: refName(companyOf(p), "—"),
    hash: certificate.number || idOf(evaluation) || "—",
    score: hasScore ? score.toFixed(1) : "—",
    scoreValue: hasScore ? score : 0,
    grade: evaluation.grade || "",
    gradePoint: evaluation.gradePoint ?? (hasScore ? (score / 25).toFixed(1) : "—"),
    verdict: passed === null ? "PENDING" : passed ? "PASS" : "FAIL",
    passed,
    distinction: hasScore && score >= 90 ? "Distinction" : "",
    components: componentList,
    rubric: componentList.map((c) => ({ label: c.title, value: c.normalized })),
    signoffs: [
      p.mentor || p.mentorId ? {
        initials: initials(personName(p.mentor || p.mentorId)),
        name: personName(p.mentor || p.mentorId),
        role: language === "ar" ? "المشرف" : "Mentor",
        company: refName(companyOf(p), ""),
        status: evaluation.status ? statusText(evaluation.status) : "—",
        stamp: fmtDate(evaluation.computedAt || evaluation.updatedAt, language, true),
        key: idOf(evaluation) || "—",
        note: evaluation.notes || "",
      } : null,
      evaluation.approvedBy ? {
        initials: initials(personName(evaluation.approvedBy)),
        name: personName(evaluation.approvedBy),
        role: language === "ar" ? "إدارة الكلية" : "College admin",
        company: "",
        status: "Approved",
        stamp: fmtDate(evaluation.approvedAt, language, true),
        key: idOf(evaluation),
        note: "",
      } : null,
    ].filter(Boolean),
  };
}
