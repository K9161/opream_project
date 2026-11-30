import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ArrowRight, BriefcaseBusiness, Building, CalendarDays, Check, Clock3, FileText, TrendingUp, UsersRound } from "lucide-react";
import { Badge, Card, Meter, Toast } from "./components/ui";
import DonutChart from "./components/DonutChart";
import { DASHBOARD } from "./data/dashboard";
import { useToast } from "./hooks/useToast";
import { useT } from "./i18n/useT";
import { getAdminIdentity } from "./utils/identity";

const STATS = [
  ["totalStudents", "Total students", "College-wide", UsersRound, "bg-[#e6f0ff] text-ca-blue"],
  ["eligibleStudents", "Eligible students", "Selected season", Check, "bg-ca-mint-soft text-ca-teal"],
  ["companies", "Registered companies", "College-wide", Building, "bg-[#e6f0ff] text-ca-blue"],
  ["activeSeasons", "Active training seasons", "College-wide", CalendarDays, "bg-[#e6f0ff] text-ca-blue"],
  ["opportunities", "Published opportunities", "Selected season", BriefcaseBusiness, "bg-[#e6f0ff] text-ca-blue"],
  ["applications", "Total applications", "Selected season", FileText, "bg-[#e6f0ff] text-ca-blue"],
  ["pendingPlacements", "Pending placement approvals", "Selected season", Clock3, "bg-ca-cream text-ca-amber"],
  ["activePlacements", "Active placements", "Selected season", TrendingUp, "bg-ca-mint-soft text-ca-teal"],
];
const STAGE_DOT = { done: "bg-ca-teal", current: "bg-ca-blue", next: "bg-slate-300" };

function PanelTitle({ title, subtitle }) {
  return (
    <div className="mb-5">
      <h2 className="text-[18px] font-semibold">{title}</h2>
      <p className="mt-0.5 text-[13px] text-ca-muted">{subtitle}</p>
    </div>
  );
}

export default function Dashboard() {
  const { t } = useT();
  const { userData } = useOutletContext();
  const [toast, showToast] = useToast();
  const [hovered, setHovered] = useState(null);
  const { stats, placement, applications, performance, season, activity } = DASHBOARD;
  const { name } = getAdminIdentity(userData);
  const maxPlacement = Math.max(...placement.map((item) => item.value));
  const panel = "border border-ca-line p-5 sm:p-6";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[18px] font-bold text-ca-blue uppercase">{t("College Admin Workspace")}</p>
          <h1 className="text-[30px] leading-tight">{name ? t("Welcome back, {name}", { name }) : t("Welcome back")}</h1>
          <p className="mt-2 text-[17px] font-medium text-ca-muted">{t("Monitor and manage your internship programs from one place.")}</p>
        </div>
        <Badge tone="blue" square>{t("DEMO DATA · For visual demonstration only")}</Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map(([key, label, scope, Icon, iconClass]) => (
          <Card key={key} as="div" className="flex gap-3 border border-ca-line p-4">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconClass}`}><Icon size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-ca-muted">{t(label)}</p>
              <p className={`text-[30px] leading-tight ${key === "pendingPlacements" ? "text-ca-amber" : ""}`}>{stats[key].toLocaleString("en-US")}</p>
              <p className="text-[13px] text-ca-muted">{t(scope)}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className={panel}>
          <PanelTitle title={t("Student placement overview")} subtitle={t("Selected season · Stage comparison, groups overlap")} />
          <ul className="space-y-2">
            {placement.map((item) => (
              <li key={item.label} onMouseEnter={() => setHovered(item.label)} onMouseLeave={() => setHovered(null)} className="grid grid-cols-[7.5rem_1fr_5.5rem] items-center gap-3 rounded-md py-2 text-[14px] hover:bg-ca-lav">
                <span className="font-medium">{t(item.label)}</span>
                <span className="block h-4 bg-ca-lav"><span className="block h-full rounded-e" style={{ width: `${(item.value / maxPlacement) * 100}%`, background: item.color }} /></span>
                <span className="font-bold">{item.value}{hovered === item.label && <span className="ms-2 text-[12px] font-medium text-ca-muted">{Math.round((item.value / placement[0].value) * 100)}%</span>}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] text-ca-muted">{t("{n} eligible students are still awaiting placement.", { n: placement[3].value })}</p>
        </Card>
        <Card className={panel}>
          <PanelTitle title={t("Applications overview")} subtitle={t("{n} applications · Mutually exclusive current statuses", { n: stats.applications })} />
          <DonutChart data={applications} unit="applications" />
        </Card>

        <Card className={panel}>
          <PanelTitle title={t("Training performance")} subtitle={t("Selected season · Demonstration rates")} />
          <div className="space-y-4">
            {performance.map((item) => (
              <div key={item.label}>
                <p className="mb-1.5 flex justify-between text-[14px] font-medium"><span>{t(item.label)}</span><span className="font-semibold">{item.value}%</span></p>
                <Meter value={item.value} label={t(item.label)} color={item.color} track="bg-ca-lav" />
              </div>
            ))}
          </div>
        </Card>
        <Card className={panel}>
          <PanelTitle title={t("Season progress")} subtitle={t(season.name)} />
          <div className="rounded-lg bg-ca-mint-soft p-4">
            <p className="mb-2 text-[13px] font-semibold text-ca-teal">{t("Active training · {week} of {weeks} weeks", season)}</p>
            <Meter value={(season.week / season.weeks) * 100} label={t("Season progress")} track="bg-white" />
          </div>
          <ol className="mt-4 space-y-3 text-[14px]">
            {season.stages.map((stage) => (
              <li key={stage.label} aria-current={stage.state === "current" ? "step" : undefined} className={`flex items-center gap-3 ${stage.state === "current" ? "font-bold" : ""}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${STAGE_DOT[stage.state]}`} />
                <span className="flex-1">{t(stage.label)}</span>
                <span className={stage.state === "current" ? "text-ca-blue" : "text-ca-muted"}>{t(stage.status)}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PanelTitle title={t("Recent activity")} subtitle={t("College-wide activity · Demonstration records")} />
          {/* API: اربطه بصفحة سجل التدقيق الكامل عند توفرها. */}
          <button type="button" onClick={() => showToast(t("The full audit log is not connected yet."))} className="inline-flex items-center gap-1 text-[14px] font-semibold text-ca-blue hover:underline">{t("View audit log")}<ArrowRight size={15} className="rtl:rotate-180" aria-hidden="true" /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-start text-[14px]">
            <thead className="bg-ca-lav text-[13px] text-ca-muted">
              <tr>{["Activity", "Related entity", "Performed by", "Date & time", "Status"].map((head) => <th key={head} scope="col" className="px-3 py-3 text-start font-medium">{t(head)}</th>)}</tr>
            </thead>
            <tbody>
              {activity.map((item) => (
                <tr key={item.id} className="even:bg-ca-lav/60">
                  <td className="px-3 py-3.5 font-semibold">{t(item.activity)}</td>
                  <td className="px-3 py-3.5 text-ca-muted">{t(item.entity)}</td>
                  <td className="px-3 py-3.5 text-ca-muted">{t(item.by)}</td>
                  <td className="px-3 py-3.5 text-ca-muted"><bdi dir="ltr">{item.time}</bdi></td>
                  <td className="px-3 py-3.5"><Badge tone={item.tone} square className="min-w-24">{t(item.status)}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-ca-muted">{t("All timestamps shown in Arabia Standard Time (UTC+3).")}</p>
      </Card>
      <Toast message={toast} />
    </div>
  );
}
