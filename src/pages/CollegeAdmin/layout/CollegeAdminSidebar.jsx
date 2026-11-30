import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Bell, BriefcaseBusiness, Building2, ChartNoAxesColumn, Database, GraduationCap, House, LogOut, Settings, ThumbsUp, UserRoundCheck } from "lucide-react";
import { Confirm } from "../components/ui";
import { useT } from "../i18n/useT";

const LINKS = [
  ["dashboard", "Dashboard", House],
  ["opportunity-approval", "Opportunity Approval", Building2],
  ["students", "Student Management", UserRoundCheck],
  ["companies", "Company Management", BriefcaseBusiness],
  ["results", "Student Results", Database],
  ["placement-approval", "Placement Approval", ThumbsUp],
  ["bulk-import", "Bulk Import", ChartNoAxesColumn],
];
const FOOTER_LINKS = [["notifications", "Notifications", Bell], ["profile", "Profile & Settings", Settings]];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] no-underline transition-colors max-lg:justify-center max-lg:px-2 ${isActive ? "bg-ca-lav font-semibold text-ca-navy" : "text-ca-muted hover:bg-ca-lav hover:text-ca-ink"}`;

export default function CollegeAdminSidebar({ logOut }) {
  const { t } = useT();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const renderLink = ([path, label, Icon]) => (
    <NavLink key={path} to={`/college-admin/${path}`} title={t(label)} aria-label={t(label)} className={linkClass}>
      <Icon size={18} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
      <span className="max-lg:hidden">{t(label)}</span>
    </NavLink>
  );

  return (
    <aside className="sticky top-0 flex h-dvh w-[260px] shrink-0 flex-col overflow-y-auto border-e border-ca-line bg-white max-lg:w-[68px] print:hidden">
      <div className="flex min-h-20 items-center gap-3 border-b border-ca-line px-5 max-lg:justify-center max-lg:px-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b2540] text-white"><GraduationCap size={21} aria-hidden="true" /></span>
        <span className="leading-tight max-lg:hidden">
          <span className="block text-[16px] font-bold text-[#0b2540]">OPREAM</span>
          <span className="block text-[12px] text-ca-muted">{t("Academic Internship")}</span>
        </span>
      </div>
      <nav aria-label={t("College Admin")} className="flex-1 space-y-0.5 px-3 py-4 max-lg:px-2">
        <p className="px-3 pb-2 text-[12px] font-medium tracking-wide text-ca-muted uppercase max-lg:hidden">{t("College Admin")}</p>
        {LINKS.map(renderLink)}
      </nav>
      <div className="space-y-0.5 border-t border-ca-line px-3 py-3 max-lg:px-2">
        {FOOTER_LINKS.map(renderLink)}
        <button type="button" title={t("Log Out")} aria-label={t("Log Out")} onClick={() => setConfirmOpen(true)} className={`w-full ${linkClass({ isActive: false })}`}>
          <LogOut size={18} strokeWidth={1.75} className="shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span className="max-lg:hidden">{t("Log Out")}</span>
        </button>
      </div>
      {confirmOpen && (
        <Confirm title={t("Log out of the portal?")} body={t("You will return to the login screen. Unsaved changes will be lost.")} confirmLabel={t("Log Out")} variant="dangerSolid" icon={LogOut} onConfirm={logOut} onClose={() => setConfirmOpen(false)} />
      )}
    </aside>
  );
}
