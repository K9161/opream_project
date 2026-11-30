import { useState } from "react";
import { CircleAlert, Files, Send, X } from "lucide-react";
import { Badge, Button, Card, Field, Select } from "./ui";
import { GUIDELINE_FILE, RETURN_CAUSES } from "../data/opportunities";
import { useT } from "../i18n/useT";

const MIN_NOTES = 20;

export default function ReturnPanel({ opportunity, onClose, onSubmit }) {
  const { t } = useT();
  const [cause, setCause] = useState(RETURN_CAUSES[0]);
  const [notes, setNotes] = useState(opportunity.draftNotes);
  const [attached, setAttached] = useState(true);
  const [certified, setCertified] = useState(false);
  const seats = opportunity.tracks.reduce((sum, [, count]) => sum + count, 0);
  const ready = certified && notes.trim().length >= MIN_NOTES;

  function submit(event) {
    event.preventDefault();
    if (ready) onSubmit({ cause, notes: notes.trim(), attached });
  }

  return (
    <Card as="aside" aria-label={t("Return Opportunity for Revision")} className="min-w-0 self-start shadow-lg xl:sticky xl:top-24">
      <div className="flex items-start gap-3 rounded-t-xl bg-ca-lav/60 p-5">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2"><Badge tone="mint">{t("Action Required")}</Badge><code dir="ltr" className="text-[12px] text-ca-muted">{opportunity.ref}</code></p>
          <h2 className="mt-1 text-[17px] font-semibold">{t("Return Opportunity for Revision")}</h2>
          <p className="truncate text-[12px] text-[#444b5d]">{opportunity.company} • {opportunity.title}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("Close")} className="rounded-lg bg-ca-lav2 p-2 text-ca-muted"><X size={16} /></button>
      </div>
      <form onSubmit={submit} className="space-y-4 p-5">
        <div className="rounded-lg bg-ca-lav p-4">
          <p className="text-[12px] font-semibold tracking-wide text-ca-muted uppercase">{t("Curricular Inspection Summary")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
            <div className="rounded-md bg-white p-3"><p className="text-[#444b5d]">{t("Requested Quota")}</p><p className="font-bold">{t("{n} Students", { n: seats })}</p></div>
            <div className="rounded-md bg-white p-3"><p className="text-[#444b5d]">{t("Syllabus Match")}</p><p className={`font-bold ${opportunity.deviations.length ? "text-ca-red" : "text-ca-teal"}`}>{opportunity.fit}%{opportunity.deviations.length > 0 && ` (${t("Needs Refactor")})`}</p></div>
          </div>
          {opportunity.deviations.length > 0 && (
            <>
              <p className="mt-3 text-[12px] font-semibold">{t("Identified Deviations from KSU Criteria:")}</p>
              <ul className="mt-1 space-y-1.5 text-[12px] text-[#444b5d]">
                {opportunity.deviations.map((item) => <li key={item} className="flex gap-2"><CircleAlert size={14} className="mt-0.5 shrink-0 text-ca-red" aria-hidden="true" />{t(item)}</li>)}
              </ul>
            </>
          )}
        </div>
        <Field label={t("Primary Cause / Category")} required>
          <Select value={cause} onChange={setCause} className="w-full bg-ca-lav" options={RETURN_CAUSES.map((value) => ({ value, label: t(value) }))} />
        </Field>
        <Field label={t("Notes & Required Revisions")} required>
          <textarea rows={5} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full resize-y rounded-lg bg-ca-lav p-3 text-[14px] outline-none focus:ring-2 focus:ring-blue-300" />
          <span className="block text-[12px] text-ca-muted">{t("Visible to Company Admin")} · {t("At least {min} characters", { min: MIN_NOTES })}</span>
        </Field>
        <div>
          <p className="mb-1 flex justify-between text-[13px] font-semibold">{t("Dean's Curricular Guidelines Attachment")}<span className="font-normal text-ca-muted">{t("Optional")}</span></p>
          {attached ? (
            <div className="flex items-center gap-3 rounded-lg bg-ca-lav p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-ca-navy"><Files size={17} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><p dir="ltr" className="truncate text-[13px] font-semibold">{GUIDELINE_FILE.name}</p><p className="text-[12px] text-ca-muted">{GUIDELINE_FILE.size} • {t("Automated Dean Benchmark")}</p></div>
              <button type="button" onClick={() => setAttached(false)} aria-label={t("Remove attachment")} className="rounded-md bg-white p-1.5 text-ca-muted"><X size={14} /></button>
            </div>
          ) : <Button small onClick={() => setAttached(true)}>{t("Attach guideline again")}</Button>}
          <p className="mt-1 text-[12px] text-ca-muted">{t("Corporate host will receive this guideline alongside your formal commentary.")}</p>
        </div>
        <label className="flex gap-2.5 rounded-lg bg-ca-lav p-3 text-[12px] leading-4 font-medium">
          <input type="checkbox" checked={certified} onChange={(e) => setCertified(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-ca-navy" />
          {t("I certify under Academic Council Bylaws that this decision follows CCIS curriculum evaluation standards and logs an auditable entry in the college registry.")}
        </label>
        <div className="flex gap-2"><Button variant="soft" onClick={onClose}>{t("Cancel")}</Button><Button variant="navy" type="submit" icon={Send} disabled={!ready} className="flex-1">{t("Submit Academic Revision Request")}</Button></div>
      </form>
    </Card>
  );
}
