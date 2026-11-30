import { useState } from "react";
import { BadgeCheck, Gavel, TriangleAlert } from "lucide-react";
import { Button, Modal } from "./ui";
import { useT } from "../i18n/useT";

const MIN = 20;
const MAX = 280;

// Asks for a written justification before a suspend, terminate or reject action.
export default function ReasonModal({ title, subtitle, icon, warningTitle, warning, placeholder, confirmLabel, danger = false, onConfirm, onClose }) {
  const { t } = useT();
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= MIN;

  return (
    <Modal
      title={title} subtitle={subtitle} icon={icon} iconClass={danger ? "bg-ca-rose text-ca-red" : "bg-[#fff0bf] text-ca-amber"} onClose={onClose}
      footer={<><Button variant="soft" onClick={onClose}>{t("Cancel")}</Button><Button variant={danger ? "dangerSolid" : "amber"} icon={BadgeCheck} disabled={!valid} onClick={() => onConfirm(reason.trim())}>{confirmLabel}</Button></>}
    >
      <div className={`flex gap-3 rounded-lg p-4 text-[14px] leading-5 ${danger ? "bg-ca-rose text-ca-red" : "bg-ca-cream text-ca-amber"}`}>
        <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div><p className="text-[13px] font-bold">{warningTitle}</p><p className="mt-1">{warning}</p></div>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="action-reason" className="text-[14px] font-semibold">{t("Reason for Action")} <span className="text-ca-red">*</span></label>
        <span id="action-reason-count" className="text-[12px] text-ca-muted">{t("{n} / {max} (Min. {min} chars)", { n: reason.length, max: MAX, min: MIN })}</span>
      </div>
      <textarea id="action-reason" aria-describedby="action-reason-count" rows={4} maxLength={MAX} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={placeholder} className="mt-2 w-full resize-none rounded-lg bg-ca-lav p-3 text-[14px] outline-none focus:ring-2 focus:ring-blue-300" />
      <p className="mt-1 flex items-center gap-1.5 text-[12px] text-ca-muted"><Gavel size={13} className="shrink-0" aria-hidden="true" />{t("Logged into the immutable Dean Academic Affairs Audit Trail (Bilingual AR/EN archive).")}</p>
    </Modal>
  );
}
