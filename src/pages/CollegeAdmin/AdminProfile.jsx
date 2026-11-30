import { useOutletContext } from "react-router-dom";
import { Card, DetailList } from "./components/ui";
import LanguageToggle from "./components/LanguageToggle";
import { useT } from "./i18n/useT";
import { getAdminIdentity } from "./utils/identity";

export default function AdminProfile() {
  const { t } = useT();
  const { userData } = useOutletContext();
  const { name, title, email } = getAdminIdentity(userData);
  return (
    <div className="space-y-5">
      <h1 className="text-[26px] font-semibold">{t("Profile & Settings")}</h1>
      <Card className="p-5"><DetailList items={[[t("Name"), name || "—"], [t("Job title"), t(title)], [t("Email"), email || "—"], [t("College"), t("College of Computer & Information Sciences")]]} /></Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5"><p className="font-semibold">{t("Language")}</p><LanguageToggle /></Card>
    </div>
  );
}
