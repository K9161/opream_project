import { Bell } from "lucide-react";
import { Card, EmptyState } from "./components/ui";
import { useT } from "./i18n/useT";

// API: اعرض هنا إشعارات مسؤول الكلية عند توفر الـ endpoint.
export default function AdminNotifications() {
  const { t } = useT();
  return (
    <div className="space-y-5">
      <h1 className="text-[26px] font-semibold">{t("Notifications")}</h1>
      <Card><EmptyState icon={Bell} title={t("No notifications yet.")} /></Card>
    </div>
  );
}
