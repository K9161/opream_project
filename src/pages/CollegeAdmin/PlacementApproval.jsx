import { ThumbsUp } from "lucide-react";
import { Card, EmptyState } from "./components/ui";
import { useT } from "./i18n/useT";

// The supplied design has only the sidebar for this screen, so its content is still to be designed.
export default function PlacementApproval() {
  const { t } = useT();
  return (
    <div className="space-y-5">
      <h1 className="text-[26px] font-semibold">{t("Placement Approval")}</h1>
      <Card><EmptyState icon={ThumbsUp} title={t("Placement approvals are not available yet.")} body={t("This screen is waiting for its design and API.")} /></Card>
    </div>
  );
}
