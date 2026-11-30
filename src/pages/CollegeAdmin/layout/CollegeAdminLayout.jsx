import { Link, Outlet } from "react-router-dom";
import { Bell, CalendarDays } from "lucide-react";
import CollegeAdminSidebar from "./CollegeAdminSidebar";
import LanguageToggle from "../components/LanguageToggle";
import { initials } from "../data/demoNames";
import { COHORT } from "../data/results";
import { useT } from "../i18n/useT";
import { getAdminIdentity } from "../utils/identity";

export default function CollegeAdminLayout({ userData, logOut }) {
  const { t } = useT();
  const { name, title } = getAdminIdentity(userData);

  return (
    <div className="flex min-h-screen bg-[#f9f9ff] text-ca-ink">
      <CollegeAdminSidebar logOut={logOut} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(19,27,46,0.05)] sm:px-8 print:hidden">
          <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1">
            <div className="min-w-0 leading-tight">
              <p className="text-[16px] font-semibold">{t("King Saud University")}</p>
              <p className="text-[12px] text-ca-muted">{t("College of Computer & Information Sciences")}</p>
            </div>
            {/* API: اجعلها قائمة اختيار عندما يوفر الخادم قائمة المواسم. */}
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-ca-lav px-2.5 py-1.5 text-[13px] font-semibold"><CalendarDays size={15} className="text-ca-navy" aria-hidden="true" />{t(COHORT)}</span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <Link to="/college-admin/notifications" aria-label={t("Notifications")} className="rounded-lg p-2 text-ca-ink hover:bg-ca-lav"><Bell size={19} /></Link>
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c5cdf5] bg-ca-lav2 text-[13px] font-semibold text-ca-navy">{initials(name || t("College Admin"))}</span>
            <div className="hidden leading-tight md:block">
              <p className="text-[14px]">{name || t("College Admin")}</p>
              <p className="text-[14px] font-semibold">{t(title)}</p>
            </div>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-8 sm:py-8"><div className="mx-auto max-w-[1280px]"><Outlet context={{ userData }} /></div></main>
      </div>
    </div>
  );
}
