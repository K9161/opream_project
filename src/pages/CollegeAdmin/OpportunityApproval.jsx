import { useState } from "react";
import { ArrowUpRight, BadgeCheck, Ban, BookOpen, CalendarCheck, CircleCheck, CircleX, ClipboardList, Download, FilterX, Hourglass, IdCard, MessageSquareReply, RotateCcw, SearchX, ShieldCheck, Armchair } from "lucide-react";
import { Badge, Button, Card, Confirm, DetailList, EmptyState, Modal, SearchInput, Select, Toast } from "./components/ui";
import ReasonModal from "./components/ReasonModal";
import ReturnPanel from "./components/ReturnPanel";
import { COMPANY_ICONS } from "./components/icons";
import { OPPORTUNITIES, OPPORTUNITY_COUNTS, OPPORTUNITY_KPIS } from "./data/opportunities";
import { COHORT } from "./data/results";
import { useToast } from "./hooks/useToast";
import { useT } from "./i18n/useT";

const ALL = "All";
const TABS = [
  ["pending", "Pending Approval", Hourglass], ["approved", "Approved", CircleCheck],
  ["returned", "Returned", RotateCcw], ["rejected", "Rejected", CircleX],
];
const SORTS = [["submitted", "Submitted: Oldest first"], ["high", "Alignment: High to Low"], ["low", "Alignment: Low to High"]];
const seatsOf = (item) => item.tracks.reduce((sum, [, count]) => sum + count, 0);

function OpportunityCard({ item, selected, onApprove, onReturn, onReject, onInspect }) {
  const { t } = useT();
  const Icon = COMPANY_ICONS[item.icon];
  const weak = item.deviations.length > 0;
  return (
    <Card as="article" className={`border-s-4 p-5 ${selected ? "border-ca-navy shadow-md" : "border-transparent"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${selected ? "bg-ca-navy text-white" : "bg-ca-lav2 text-ca-navy"}`}><Icon size={21} aria-hidden="true" /></span>
        <div className="min-w-48 flex-1">
          <p className="flex flex-wrap items-center gap-2"><span className="text-[15px] font-semibold">{item.company}</span><Badge tone="mint">{t(item.tier)}</Badge></p>
          <p className="text-[12px] text-[#444b5d]">{t("Entity CR: {cr}", { cr: item.cr })} • {t(item.site)}</p>
        </div>
        <div className="text-end"><Badge tone={weak ? "lav" : "mintSoft"} icon={weak ? BookOpen : BadgeCheck}>{t("{n}% Syllabus Fit", { n: item.fit })}</Badge><p className="mt-1 text-[12px] text-ca-muted">{t(item.fitNote)}</p></div>
      </div>
      <h2 className="mt-4 text-[20px] leading-7 font-semibold">{t(item.title)}</h2>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium"><span className="text-ca-navy">{item.departments.map((name) => t(name)).join(" & ")}</span><Badge tone="lav">{t("{n} ECTS Accredited", { n: item.ects })}</Badge><span className="text-[#444b5d]">{t("{weeks} Weeks ({hours} Total Hrs)", item)}</span></p>
      <div className="mt-4 rounded-lg bg-ca-lav p-4">
        <p className="flex flex-wrap justify-between gap-2 text-[12px] font-semibold tracking-wide uppercase"><span className="text-[#444b5d]">{t("Approved Sub-Tracks & Capacity")}</span><span className="text-ca-navy">{t("{n} Total Accredited Seats", { n: seatsOf(item) })}</span></p>
        <ul className="mt-2 space-y-2">
          {item.tracks.map(([name, count], index) => (
            <li key={name}><span className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-[13px] font-medium"><span className={`h-2 w-2 rounded-full ${index % 2 ? "bg-ca-teal" : "bg-ca-navy"}`} />{t(name)}<span className={`font-semibold ${index % 2 ? "text-ca-teal" : "text-ca-navy"}`}>{t("{n} Seats", { n: count })}</span></span></li>
          ))}
        </ul>
      </div>
      <p className="mt-4 flex gap-2 text-[13px] text-[#444b5d]"><CalendarCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{t("Submitted {date} by {by}", { date: item.submitted, by: item.by })}</p>
      <p className="mt-1 flex gap-2 text-[13px] text-[#444b5d]"><IdCard size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{t("Designated Mentor: {name}", { name: item.mentor })}</p>
      {item.note && <p className="mt-3 rounded-lg bg-ca-cream p-3 text-[13px] whitespace-pre-line text-ca-amber"><b>{t("Decision notes")}:</b> {item.note}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {item.state === "pending" && <><Button variant="teal" icon={BadgeCheck} onClick={onApprove}>{t("Approve Opportunity")}</Button><Button icon={MessageSquareReply} onClick={onReturn}>{t("Return with Notes")}</Button><Button variant="dangerGhost" icon={Ban} onClick={onReject}>{t("Reject")}</Button></>}
        <button type="button" onClick={onInspect} className="inline-flex items-center gap-1 px-1 py-2 text-[13px] font-semibold text-ca-navy hover:underline">{t("Inspect Full Syllabus")}<ArrowUpRight size={15} className="rtl:-scale-x-100" aria-hidden="true" /></button>
      </div>
    </Card>
  );
}

export default function OpportunityApproval() {
  const { t } = useT();
  const [items, setItems] = useState(() => OPPORTUNITIES.map((item) => ({ ...item, state: "pending", note: "" })));
  const [tab, setTab] = useState("pending");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState(ALL);
  const [sort, setSort] = useState("submitted");
  const [returnId, setReturnId] = useState(OPPORTUNITIES[0].id);
  const [dialog, setDialog] = useState(null); // { type, item }
  const [toast, showToast] = useToast();

  const departments = [...new Set(OPPORTUNITIES.flatMap((item) => item.departments))];
  const needle = query.trim().toLowerCase();
  const visible = items
    .filter((item) => item.state === tab && (department === ALL || item.departments.includes(department)) && (!needle || [item.title, item.company, item.cr, item.ref].some((text) => text.toLowerCase().includes(needle))))
    .sort((a, b) => (sort === "submitted" ? a.id - b.id : sort === "high" ? b.fit - a.fit : a.fit - b.fit));
  const countOf = (state) => OPPORTUNITY_COUNTS[state] + items.filter((item) => item.state === state).length;
  const returning = tab === "pending" ? visible.find((item) => item.id === returnId) : null;
  const filtered = Boolean(needle) || department !== ALL;
  const clear = () => { setQuery(""); setDepartment(ALL); setSort("submitted"); };
  const close = () => setDialog(null);

  function decide(item, state, note, message) {
    // API: أرسل القرار (وملاحظاته) إلى endpoint الاعتماد، وانقل الفرصة بين التبويبات بعد نجاح الخادم فقط.
    setItems((previous) => previous.map((entry) => (entry.id === item.id ? { ...entry, state, note } : entry)));
    if (returnId === item.id) setReturnId(null);
    close();
    showToast(t(message));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-[13px] font-medium"><span className="font-semibold text-ca-navy uppercase">{t("Accreditation Desk")}</span> / {t("Curricular Governance")} / <b>{t("Active Cycle Review")}</b></p>
          <h1 className="text-[26px] leading-9 font-semibold">{t("Opportunity Accreditation & Approvals")}</h1>
          <p className="text-[14px] text-[#444b5d]">{t("Review, inspect curriculum alignment, and approve corporate internship opportunities for academic credit.")}</p>
        </div>
        <dl className="flex flex-wrap gap-2 rounded-xl bg-ca-lav p-1.5 text-[12px]">
          {[[ShieldCheck, "Accreditation Rate", t("{n} Target", { n: OPPORTUNITY_KPIS.accreditation }), ""], [Armchair, "Capacity Verified", t("{n} Seats", { n: OPPORTUNITY_KPIS.verified }), ""], [ClipboardList, "Review SLA", t("{n} Overdue (>48h)", { n: OPPORTUNITY_KPIS.overdue }), "text-ca-red"]].map(([Icon, label, value, color]) => (
            <div key={label} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2"><Icon size={16} className={color || "text-ca-teal"} aria-hidden="true" /><div><dt className="font-medium uppercase">{t(label)}</dt><dd className={`font-bold ${color}`}>{value}</dd></div></div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map(([key, label, Icon]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-[14px] font-medium ${tab === key ? "bg-ca-navy text-white" : "bg-white text-ca-ink hover:bg-ca-lav"}`}>
              <Icon size={16} aria-hidden="true" />{t(label)}<span className={`rounded-full px-2 text-[12px] font-semibold ${tab === key ? "bg-white/20" : "bg-ca-lav2"}`}>{countOf(key)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* API: اربط الزرين بملف المعايير الرسمي وendpoint تصدير الملف المضغوط. */}
          <Button variant="soft" icon={BookOpen} onClick={() => showToast(t("This file is not connected yet."))}>{t("KSU Syllabi Standards 2024")}</Button>
          <Button variant="soft" icon={Download} onClick={() => showToast(t("This file is not connected yet."))}>{t("Export Dossier (ZIP)")}</Button>
        </div>
      </div>

      <Card as="div" className="grid gap-2 p-4 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <SearchInput value={query} onChange={setQuery} placeholder={t("Filter by opportunity title, corporate host...")} />
        <Select label={t("Department")} value={department} onChange={setDepartment} options={[{ value: ALL, label: t("All departments") }, ...departments.map((value) => ({ value, label: t(value) }))]} />
        <Select label={t("Cycle")} value={COHORT} onChange={() => {}} options={[{ value: COHORT, label: t("Cycle: {name}", { name: t(COHORT) }) }]} />
        <Select label={t("Sort")} value={sort} onChange={setSort} options={SORTS.map(([value, label]) => ({ value, label: t(label) }))} />
        <Button variant="pale" icon={FilterX} aria-label={t("Clear filters")} title={t("Clear filters")} onClick={clear} />
      </Card>

      <div className={`grid grid-cols-1 gap-4 ${returning ? "xl:grid-cols-[minmax(0,1fr)_400px]" : ""}`}>
        <div className="min-w-0 space-y-4">
          {visible.map((item) => (
            <OpportunityCard key={item.id} item={item} selected={returning?.id === item.id} onApprove={() => setDialog({ type: "approve", item })} onReturn={() => setReturnId(item.id)} onReject={() => setDialog({ type: "reject", item })} onInspect={() => setDialog({ type: "inspect", item })} />
          ))}
          {visible.length === 0 && <Card><EmptyState icon={SearchX} title={t(filtered ? "No opportunities match these filters." : "No opportunities to show here.")} body={filtered ? "" : t("Earlier decisions will load from the server. Decisions you make now appear here.")}>{filtered && <Button onClick={clear}>{t("Clear filters")}</Button>}</EmptyState></Card>}
          {visible.length > 0 && tab !== "pending" && <p className="text-[13px] text-ca-muted">{t("Earlier decisions will load from the server. Decisions you make now appear here.")}</p>}
        </div>
        {returning && <ReturnPanel key={returning.id} opportunity={returning} onClose={() => setReturnId(null)} onSubmit={({ cause, notes }) => decide(returning, "returned", `${t(cause)}\n${notes}`, "Revision request recorded in this demo list.")} />}
      </div>

      {dialog?.type === "approve" && <Confirm title={t("Approve this opportunity?")} body={`${t(dialog.item.title)} — ${dialog.item.company}`} confirmLabel={t("Approve Opportunity")} variant="teal" icon={BadgeCheck} onConfirm={() => decide(dialog.item, "approved", "", "Opportunity approved in this demo list.")} onClose={close} />}
      {dialog?.type === "reject" && <ReasonModal danger title={t("Reject Opportunity — {name}", { name: dialog.item.company })} subtitle={dialog.item.ref} icon={Ban} warningTitle={t("Rejection Warning")} warning={t("Students will not be able to apply to this opportunity. The company will see your reason.")} placeholder={t("Explain why this opportunity cannot be accredited...")} confirmLabel={t("Confirm Rejection")} onConfirm={(reason) => decide(dialog.item, "rejected", reason, "Opportunity rejected in this demo list.")} onClose={close} />}
      {dialog?.type === "inspect" && (
        <Modal title={t(dialog.item.title)} subtitle={dialog.item.ref} icon={BookOpen} onClose={close}>
          <DetailList items={[["Company", dialog.item.company], ["Departments", dialog.item.departments.map((name) => t(name)).join(", ")], ["Duration", t("{weeks} Weeks ({hours} Total Hrs)", dialog.item)], ["Credits", `${dialog.item.ects} ECTS`], ...dialog.item.tracks.map(([name, count]) => [name, t("{n} Seats", { n: count })])].map(([label, value]) => [t(label), value])} />
          {dialog.item.deviations.length > 0 && <ul className="mt-4 list-disc space-y-1 ps-5 text-[14px] text-ca-red">{dialog.item.deviations.map((text) => <li key={text}>{t(text)}</li>)}</ul>}
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
