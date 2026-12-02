import { ArrowRight, BadgeCheck, BriefcaseBusiness, Building2, CalendarDays, Clock3, FileText, TrendingUp, UsersRound } from "lucide-react";
import { useI18n } from "../useI18n";
import { platformApi, seasonsApi, asList, getStoredUser, useApi } from "../api";
import { kpiView } from "../api/kpis";
import { fmtDate, idOf, personName, statusKey, statusText } from "../api/format";
import { ErrorBox } from "../Component/ApiState";

function seasonProgress(seasons, language) {
  const active = seasons.find((s) => /(active|open|published|running)/.test(statusKey(s.status))) || seasons[0];
  if (!active) return null;
  const start = new Date(active.startDate);
  const end = new Date(active.endDate);
  const totalWeeks = Math.max(1, Math.round((end - start) / (7 * 86400000)));
  const currentWeek = Math.min(totalWeeks, Math.max(0, Math.ceil((Date.now() - start) / (7 * 86400000))));
  const st = statusKey(active.status);
  const order = ["draft", "published", "closed", "archived"];
  const idx = Math.max(0, order.findIndex((o) => st.includes(o)));
  return {
    title: `${active.title || active.name || "—"} · ${fmtDate(active.startDate, language)} – ${fmtDate(active.endDate, language)}`,
    currentWeek,
    totalWeeks,
    stages: ["Draft", "Published", "Closed", "Archived"].map((label, i) => ({
      label,
      status: i < idx ? "Complete" : i === idx ? "Current" : "Upcoming",
      color: i < idx ? "#0f8b83" : i === idx ? "#1d4ed8" : "#cbd5e1",
    })),
  };
}

async function loadDashboard(language) {
  const [kpis, audit, seasons] = await Promise.all([
    platformApi.kpis(),
    platformApi.audit().catch(() => []),
    seasonsApi.list().catch(() => []),
  ]);
  const view = kpiView(kpis);
  view.seasonProgress = seasonProgress(asList(seasons, "seasons"), language);
  view.audit = asList(audit, "audit", "logs", "entries").slice(0, 8).map((row) => ({
    id: idOf(row),
    activity: statusText(row.action),
    entity: `${row.entity || ""}${row.entityId ? ` · ${String(row.entityId).slice(-6)}` : ""}`,
    actor: personName(row.actor || row.user || row.userId, "—"),
    date: fmtDate(row.createdAt || row.at, language, true),
    status: statusText(row.status || "done"),
  }));
  return view;
}

const EMPTY = { placementOverview: [], applicationStatuses: [], trainingPerformance: [], audit: [], seasonProgress: null };

const text = {
  en: {
    eyebrow: "College admin workspace",
    welcome: "Welcome back, Dr. Ahmed",
    subtitle: "Monitor and manage your internship programs from one place.",
    demo: "DEMO DATA · For visual demonstration only",
    placement: "Student placement overview",
    placementSub: "Selected season - Stage comparison, groups overlap",
    awaiting: "eligible students are still awaiting placement.",
    applications: "Applications overview",
    applicationsSub: "applications - Mutually exclusive current statuses",
    training: "Training performance",
    trainingSub: "Selected season - Demonstration rates",
    season: "Season progress",
    activity: "Recent activity",
    activitySub: "College-wide activity - Demonstration records",
    auditLog: "View audit log",
    activityHead: ["Activity", "Related entity", "Performed by", "Date & time", "Status"],
    footnote: "All timestamps shown in Arabia Standard Time (UTC+3).",
    collegeWide: "College-wide",
    selectedSeason: "Selected season",
  },
  ar: {
    eyebrow: "مساحة مسؤول الكلية",
    welcome: "مرحبًا بعودتك، د. أحمد",
    subtitle: "تابع وأدر برامج التدريب من مكان واحد.",
    demo: "بيانات تجريبية · للعرض فقط",
    placement: "نظرة عامة على تعيين الطلاب",
    placementSub: "الموسم المحدد - مقارنة المراحل، المجموعات متداخلة",
    awaiting: "طالب مؤهل لا يزالون بانتظار التعيين.",
    applications: "نظرة عامة على الطلبات",
    applicationsSub: "طلبًا - الحالات الحالية متنافذة",
    training: "أداء التدريب",
    trainingSub: "الموسم المحدد - نسب توضيحية",
    season: "تقدّم الموسم",
    activity: "آخر النشاطات",
    activitySub: "نشاط على مستوى الكلية - سجلات توضيحية",
    auditLog: "عرض سجل التدقيق",
    activityHead: ["النشاط", "الجهة المرتبطة", "بواسطة", "التاريخ والوقت", "الحالة"],
    footnote: "كل التواريخ بتوقيت المملكة العربية السعودية (UTC+3).",
    collegeWide: "على مستوى الكلية",
    selectedSeason: "الموسم المحدد",
  },
};

const TONES = {
  blue: "bg-blue-50 text-blue-700",
  teal: "bg-teal-50 text-teal-700",
  amber: "bg-amber-50 text-amber-700",
};

function format(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function Panel({ title, subtitle, children, className = "" }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function CollegeAdmin() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const { data: loaded, loading, error, reload } = useApi(() => loadDashboard(language), [language], { initial: EMPTY });
  const data = loaded || EMPTY;
  const AUDIT = data.audit || [];
  const me = getStoredUser();
  const cards = [
    { label: "Total students", value: format(data.totalStudents), caption: t.collegeWide, icon: UsersRound, tone: "blue" },
    { label: "Eligible students", value: format(data.eligibleStudents), caption: t.selectedSeason, icon: BadgeCheck, tone: "teal" },
    { label: "Registered companies", value: format(data.registeredCompanies), caption: t.collegeWide, icon: Building2, tone: "blue" },
    { label: "Active training seasons", value: format(data.activeSeasons), caption: t.collegeWide, icon: CalendarDays, tone: "blue" },
    { label: "Published opportunities", value: format(data.publishedOpportunities), caption: t.selectedSeason, icon: BriefcaseBusiness, tone: "blue" },
    { label: "Total applications", value: format(data.totalApplications), caption: t.selectedSeason, icon: FileText, tone: "blue" },
    { label: "Pending placement approvals", value: format(data.pendingApprovals), caption: t.selectedSeason, icon: Clock3, tone: "amber" },
    { label: "Active placements", value: format(data.activePlacements), caption: t.selectedSeason, icon: TrendingUp, tone: "teal" },
  ];

  const statuses = data.applicationStatuses || [];
  const statusTotal = statuses.reduce((sum, item) => sum + item.value, 0) || 1;
  const donutStops = statuses.map((item, index) => {
    const start = (statuses.slice(0, index).reduce((sum, entry) => sum + entry.value, 0) / statusTotal) * 100;
    const end = (statuses.slice(0, index + 1).reduce((sum, entry) => sum + entry.value, 0) / statusTotal) * 100;
    return `${item.color} ${start}% ${end}%`;
  }).join(", ");

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{language === "ar" ? `مرحبًا بعودتك، ${personName(me, "")}` : `Welcome back, ${personName(me, "")}`}</h1>
          <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        {loading && <span className="rounded-md bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-blue-700">{language === "ar" ? "جارٍ التحميل..." : "Loading..."}</span>}
      </div>
      <ErrorBox message={error} onRetry={reload} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, caption, icon: Icon, tone }) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${TONES[tone]}`}><Icon size={14} /></span>
              <p className="text-[11px] text-slate-500">{label}</p>
            </div>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p>
            <p className="mt-1 text-[11px] text-slate-500">{caption}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t.placement} subtitle={t.placementSub}>
          <div className="space-y-4">
            {(data.placementOverview || []).map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-bold text-slate-900">{format(item.value)}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${(item.value / (item.max || 1)) * 100}%`, backgroundColor: item.color }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[11px] text-slate-500">{format(Math.max(0, (data.eligibleStudents || 0) - (data.activePlacements || 0)))} {t.awaiting}</p>
        </Panel>

        <Panel title={t.applications} subtitle={`${format(data.totalApplications)} ${t.applicationsSub}`}>
          <div className="flex flex-wrap items-center justify-center gap-8">
            <div className="relative h-40 w-40 shrink-0 rounded-full" style={{ background: `conic-gradient(${donutStops})` }}>
              <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-white">
                <span className="text-xl font-bold text-slate-900">{format(data.totalApplications)}</span>
                <span className="text-[10px] text-slate-500">applications</span>
              </div>
            </div>
            <div className="grid gap-3 text-xs">
              {statuses.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-8">
                  <span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.label}</span>
                  <span className="font-bold text-slate-900">{format(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t.training} subtitle={t.trainingSub} className="lg:max-w-[420px]">
          <div className="space-y-4">
            {(data.trainingPerformance || []).map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-bold text-slate-900">{item.value}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-blue-700" style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={t.season} subtitle={data.seasonProgress?.title || "—"}>
          <div className="rounded-lg bg-teal-50 px-4 py-3 text-xs">
            <p className="font-bold text-teal-800">Active training · {data.seasonProgress?.currentWeek} of {data.seasonProgress?.totalWeeks} weeks</p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-teal-100">
              <div className="h-full rounded-full bg-teal-600" style={{ width: `${((data.seasonProgress?.currentWeek || 0) / (data.seasonProgress?.totalWeeks || 1)) * 100}%` }} />
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(data.seasonProgress?.stages || []).map((stage) => (
              <div key={stage.label} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-slate-700"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stage.color }} />{stage.label}</span>
                <span className={stage.status === "Current" ? "font-bold text-blue-700" : "text-slate-500"}>{stage.status}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <section className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div><h2 className="text-sm font-bold text-slate-900">{t.activity}</h2><p className="mt-1 text-[11px] text-slate-500">{t.activitySub}</p></div>
          <a href="#audit" onClick={(event) => { event.preventDefault(); reload(); }} className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 no-underline hover:text-blue-900">{t.auditLog} <ArrowRight size={13} /></a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-[11px]">
            <thead className="bg-slate-50 text-slate-500"><tr>{t.activityHead.map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
            <tbody>
              {AUDIT.map((row) => (
                <tr key={row.id || row.activity + row.date} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-semibold text-slate-800">{row.activity}</td>
                  <td className="px-4 py-3 text-slate-600">{row.entity}</td>
                  <td className="px-4 py-3 text-slate-600">{row.actor}</td>
                  <td className="px-4 py-3 text-slate-500">{row.date}</td>
                  <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-[10px] font-semibold ${/(review|pending)/i.test(row.status) ? "bg-amber-50 text-amber-700" : "bg-teal-50 text-teal-700"}`}>{row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {AUDIT.length === 0 && !loading && <p className="px-5 py-4 text-[11px] text-slate-500">{language === "ar" ? "لا توجد نشاطات بعد." : "No activity yet."}</p>}
      </section>
    </section>
  );
}
