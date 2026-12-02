import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  GraduationCap, BriefcaseBusiness, FileText, ClipboardList, Bell, UserRound, CircleHelp, LogOut,
  LayoutDashboard, UsersRound, FileUp, ClipboardCheck, Building2, GitBranch, Layers, Users,
  ListChecks, CalendarClock, Gavel, CheckCheck, Award, TrendingUp, ListTodo, CalendarDays, BadgeCheck, ShieldCheck,
} from "lucide-react";
import { useI18n } from "../useI18n";
import { NAV_GROUPS } from "../data/navigation";
import ConfirmModal from "./ConfirmModal";
import { roleGroup, homePathFor } from "../data/roles";

const ICONS = {
  "/mentor/dashboard": LayoutDashboard, "/mentor/tasks": ClipboardCheck, "/mentor/reports": FileText,
  "/company/dashboard": Building2, "/company/branches": GitBranch, "/company/mentors": UsersRound,
  "/company/opportunities": Layers, "/company/applicants": Users, "/company/questions": ListChecks,
  "/company/interviews": CalendarClock, "/company/decisions": Gavel,
  "/college-admin": LayoutDashboard, "/college/approvals": CheckCheck, "/students": UsersRound,
  "/college/companies": Building2, "/college/results": Award, "/college/placements": BadgeCheck,
  "/import-students": FileUp,
  "/internship": BriefcaseBusiness, "/applications": FileText, "/my-training": GraduationCap,
  "/my-tasks": ListTodo, "/exams": ClipboardList, "/my-schedule": CalendarDays,
  "/my-results": Award, "/my-progress": TrendingUp,
};

export default function StudentSidebar({ logOut, userData }) {
  const { t, language } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lang = language === "ar" ? "ar" : "en";
  // Show only the portal that matches the signed-in role; unknown roles see every portal.
  const group = roleGroup(userData);
  const groups = group ? NAV_GROUPS.filter((item) => item.key === group) : NAV_GROUPS;

  return (
    <>
      <aside className="flex h-screen w-[260px] shrink-0 flex-col overflow-y-auto border-e border-slate-100 bg-white px-3 py-4 max-sm:w-[68px] max-sm:px-2">
        <NavLink to={homePathFor(userData)} className="mb-5 flex items-center gap-2 rounded-xl px-2 py-2 text-blue-700 no-underline">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50"><GraduationCap size={21} /></span>
          <span className="max-sm:hidden"><span className="block text-sm font-bold">{t("portal")}</span><span className="block text-[10px] text-slate-500">{t("subtitle")}</span></span>
        </NavLink>

        <nav className="flex-1 space-y-4">
          {groups.map((group) => (
            <div key={group.key}>
              <p className="mb-1 px-3 text-[9px] font-bold uppercase tracking-wider text-slate-400 max-sm:hidden">{group.label[lang]}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = ICONS[item.to] || FileText;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={item.label[lang]}
                      className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-[11px] no-underline transition-colors max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}
                    >
                      <Icon size={15} className="shrink-0" />
                      <span className="max-sm:hidden">{item.label[lang]}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 space-y-0.5 border-t border-slate-100 pt-3">
          <NavLink to="/notifications" title={t("notifications")} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs no-underline max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}><Bell size={16} /><span className="max-sm:hidden">{t("notifications")}</span></NavLink>
          <NavLink to="/profile" title={t("profileSettings")} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs no-underline max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}><UserRound size={16} /><span className="max-sm:hidden">{t("profileSettings")}</span></NavLink>
          <NavLink to="/verify" title={t("verifyCertificate")} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs no-underline max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}><ShieldCheck size={16} /><span className="max-sm:hidden">{t("verifyCertificate")}</span></NavLink>
          <a href="mailto:portal-support@university.edu" title={t("supportEmail")} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-slate-500 no-underline hover:bg-slate-50 max-sm:justify-center max-sm:px-2"><CircleHelp size={16} /><span className="max-sm:hidden">{t("help")}</span></a>
          <button onClick={() => setConfirmOpen(true)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-slate-500 hover:bg-red-50 hover:text-red-600 max-sm:justify-center max-sm:px-2"><LogOut size={16} /><span className="max-sm:hidden">{t("logout")}</span></button>
        </div>
      </aside>

      <ConfirmModal
        open={confirmOpen}
        title={t("confirmLogout")}
        body={t("logoutWarning")}
        confirmLabel={t("logout")}
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={logOut}
      />
    </>
  );
}
