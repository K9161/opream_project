import { useState } from "react";
import { BadgeCheck, Ban, Building2, CircleCheck, CirclePause, CircleX, Download, Eye, FileSearch, FilterX, IdCard, PencilLine, Play, SearchX, ShieldCheck, Siren, TrendingUp, Users } from "lucide-react";
import { Badge, Button, Card, Confirm, DetailList, EmptyState, Field, Meter, Modal, Pagination, SearchInput, Select, Toast } from "./components/ui";
import ReasonModal from "./components/ReasonModal";
import { COMPANY_ICONS } from "./components/icons";
import { COMPANIES, COMPANY_STATUSES, COMPANY_SUMMARY } from "./data/companies";
import { useToast } from "./hooks/useToast";
import { useT } from "./i18n/useT";
import { downloadCsv } from "./utils/csv";

const ALL = "All";
const PAGE_SIZE = 8;
const TONES = { Active: "mintSoft", "Under Review": "yellow", Draft: "grey", Suspended: "yellow", Terminated: "red" };
const METER_NOTE = { "Under Review": "Awaiting Approval", Draft: "Unregistered", Suspended: "Frozen", Terminated: "Reassigned" };
const INPUT = "w-full rounded-lg border border-ca-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ca-blue";

function iconTone(status) {
  if (status === "Terminated") return "bg-ca-rose text-ca-red";
  return status === "Under Review" || status === "Suspended" ? "bg-ca-cream text-ca-amber" : "bg-[#e6ebf8] text-ca-navy";
}

function CompanyForm({ company, onClose, onSave }) {
  const { t } = useT();
  const [form, setForm] = useState({ name: company?.name || "", sector: company?.sector || "", seats: String(company?.seats ?? "") });
  const [errors, setErrors] = useState({});
  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  function submit(event) {
    event.preventDefault();
    const seats = Number(form.seats);
    const found = {};
    if (!form.name.trim()) found.name = t("Company name is required.");
    if (!form.sector.trim()) found.sector = t("Sector is required.");
    if (!Number.isInteger(seats) || seats < 1 || seats > 500) found.seats = t("Seats must be a whole number from 1 to 500.");
    setErrors(found);
    // API: أرسل POST/PATCH لمسودة الشركة قبل تحديث القائمة.
    if (!Object.keys(found).length) onSave({ name: form.name.trim(), sector: form.sector.trim(), seats });
  }

  return (
    <Modal title={company ? t("Edit Draft") : t("Add Partner Company")} icon={Building2} onClose={onClose} footer={<><Button variant="soft" onClick={onClose}>{t("Cancel")}</Button><Button variant="navy" type="submit" form="company-form">{t("Save draft")}</Button></>}>
      <form id="company-form" noValidate onSubmit={submit} className="space-y-4">
        <Field label={t("Company name")} required error={errors.name}><input className={INPUT} maxLength={100} value={form.name} onChange={set("name")} /></Field>
        <Field label={t("Sector")} required error={errors.sector}><input className={INPUT} maxLength={100} value={form.sector} onChange={set("sector")} /></Field>
        <Field label={t("Agreed capacity (seats)")} required error={errors.seats}><input className={INPUT} type="number" min="1" max="500" value={form.seats} onChange={set("seats")} /></Field>
      </form>
    </Modal>
  );
}

function StatCard({ label, icon: Icon, iconClass, children }) {
  return (
    <Card as="div" className="p-4">
      <div className="mb-1 flex items-start justify-between gap-3"><p className="text-[12px] font-semibold tracking-wide text-[#444b5d] uppercase">{label}</p><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${iconClass}`}><Icon size={17} aria-hidden="true" /></span></div>
      {children}
    </Card>
  );
}

export default function CompanyManagement() {
  const { t } = useT();
  const [companies, setCompanies] = useState(COMPANIES);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(ALL);
  const [sector, setSector] = useState(ALL);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type, company }
  const [toast, showToast] = useToast();

  const sectors = [...new Set(companies.map((item) => item.sector))];
  const needle = query.trim().toLowerCase();
  const visible = companies.filter((item) =>
    (!needle || [item.name, item.ref, item.sector].some((text) => text.toLowerCase().includes(needle))) &&
    (status === ALL || item.status === status) && (sector === ALL || item.sector === sector)
  );
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const awaiting = companies.filter((item) => item.status === "Under Review").length;
  const { seats, seatsTrend, occupied, compliance, audits } = COMPANY_SUMMARY;
  const close = () => setDialog(null);
  const open = (type, company) => setDialog({ type, company });
  const filterBy = (setter) => (value) => { setter(value); setPage(1); };
  const clear = () => { setQuery(""); setStatus(ALL); setSector(ALL); setPage(1); };

  function update(changes, message) {
    // API: نفّذ الإجراء (مع السبب إن وجد) على الخادم وسجّله في سجل التدقيق، ثم حدّث القائمة بعد نجاحه.
    setCompanies((previous) => previous.map((item) => (item.id === dialog.company.id ? { ...item, ...changes } : item)));
    close();
    showToast(t(message));
  }

  function saveDraft(values) {
    if (dialog.company) return update(values, "Draft saved in this demo list.");
    const id = Math.max(...companies.map((item) => item.id)) + 1;
    setCompanies((previous) => [{ id, ref: `DRAFT-${100 + id}`, tag: "Preliminary Intake Form", icon: "building", status: "Draft", seatsNote: "Uncommitted Draft", placed: 0, ...values }, ...previous]);
    clear();
    close();
    showToast(t("Draft saved in this demo list."));
  }

  function exportRegistry() {
    downloadCsv("partner-companies.csv", ["Company name", "MoU reference", "Sector", "Contract Status", "Agreed Capacity", "Active Placements"].map((head) => t(head)),
      visible.map((item) => [item.name, item.ref, t(item.sector), t(item.status), item.seats, item.placed]));
  }

  function actions(company) {
    const view = <Button key="view" small variant="pale" icon={Eye} onClick={() => open("view", company)}>{t("View Details")}</Button>;
    switch (company.status) {
      case "Active": return [view, <Button key="s" small variant="suspend" icon={CirclePause} onClick={() => open("suspend", company)}>{t("Suspend")}</Button>, <Button key="t" small variant="danger" icon={CircleX} onClick={() => open("terminate", company)}>{t("Terminate")}</Button>];
      case "Under Review": return [view, <Button key="a" small variant="teal" icon={CircleCheck} onClick={() => open("approve", company)}>{t("Approve MoU")}</Button>];
      case "Draft": return [<Button key="e" small variant="pale" icon={PencilLine} onClick={() => open("form", company)}>{t("Edit Draft")}</Button>];
      case "Suspended": return [view, <Button key="r" small variant="mint" icon={Play} onClick={() => open("reinstate", company)}>{t("Reinstate")}</Button>];
      default: return [<Button key="c" small variant="pale" icon={FileSearch} onClick={() => open("view", company)}>{t("Audit Case File")}</Button>];
    }
  }

  const target = dialog?.company;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-ca-navy uppercase"><BadgeCheck size={16} aria-hidden="true" />{t("Institutional Enterprise Registry")}</p>
          <h1 className="text-[26px] font-semibold">{t("Partner Companies & Affiliations")}</h1>
          <p className="max-w-xl text-[14px] text-[#444b5d]">{t("Manage institutional MoUs, contract compliance, training quotas, and corporate lifecycle statuses across accredited university internship programs.")}</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="pale" icon={Download} disabled={!visible.length} onClick={exportRegistry}>{t("Export Registry")}</Button><Button variant="navy" icon={Building2} onClick={() => open("form")}>{t("Add Partner Company")}</Button></div>
      </div>

      {/* API: أرقام الملخص ثابتة حتى يتوفر endpoint الإحصاءات. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("Total Contracted Capacity")} icon={Users} iconClass="bg-ca-lav2 text-ca-navy">
          <p><span className="text-[32px] leading-tight font-bold">{seats}</span> <span className="text-[14px] text-[#444b5d]">{t("Seats Allocated")}</span></p>
          <p className="flex items-center gap-1 text-[13px] font-semibold text-ca-teal"><TrendingUp size={14} aria-hidden="true" />{t("{trend} vs AY 2023-2024", { trend: seatsTrend })}</p>
        </StatCard>
        <StatCard label={t("Active Intern Placements")} icon={IdCard} iconClass="bg-ca-lav text-ca-teal">
          <p><span className="text-[32px] leading-tight font-bold">{occupied}</span> <span className="text-[14px] text-[#444b5d]">{t("/ {n} Occupied", { n: seats })}</span></p>
          <Meter value={(occupied / seats) * 100} label={t("Active Intern Placements")} className="mt-2 h-1.5" />
        </StatCard>
        <StatCard label={t("Compliance Status")} icon={ShieldCheck} iconClass="bg-ca-mint text-ca-teal">
          <p><span className="text-[32px] leading-tight font-bold text-ca-teal">{compliance}</span> <span className="text-[12px] text-[#444b5d]">{t("MoU Adherence")}</span></p>
          <p className="text-[13px] font-medium text-[#444b5d]">{t("{n} Institutional Audits Pending", { n: audits })}</p>
        </StatCard>
        <StatCard label={t("MoU Renewal Queue")} icon={Siren} iconClass="bg-ca-lav2 text-ca-red">
          <p><span className="text-[32px] leading-tight font-bold">{awaiting}</span> <span className="text-[14px] text-[#444b5d]">{t("Awaiting Approval")}</span></p>
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#444b5d]"><span className={`h-2 w-2 rounded-full ${awaiting ? "bg-ca-red" : "bg-ca-teal"}`} />{t("{n} Under Legal Review", { n: awaiting })}</p>
        </StatCard>
      </div>

      <Card as="div" className="grid gap-2 p-4 md:grid-cols-[2fr_1fr_1fr_auto]">
        <SearchInput value={query} onChange={filterBy(setQuery)} placeholder={t("Search corporate entity, MoU reference, or industry...")} />
        <Select label={t("Contract Status")} value={status} onChange={filterBy(setStatus)} options={[{ value: ALL, label: t("Status: All Contracts") }, ...COMPANY_STATUSES.map((value) => ({ value, label: t(value) }))]} />
        <Select label={t("Sector")} value={sector} onChange={filterBy(setSector)} options={[{ value: ALL, label: t("Sector: All Specializations") }, ...sectors.map((value) => ({ value, label: t(value) }))]} />
        <Button variant="pale" icon={FilterX} aria-label={t("Clear filters")} title={t("Clear filters")} onClick={clear} className="px-6" />
      </Card>

      <Card className="overflow-hidden">
        {rows.length === 0 ? <EmptyState icon={SearchX} title={t("No companies match these filters.")}><Button onClick={clear}>{t("Clear filters")}</Button></EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-[14px]">
              <thead className="bg-ca-lav text-[12px] tracking-wide text-ca-muted uppercase">
                <tr>{["Company Name & Sector", "Contract Status", "Agreed Capacity", "Active Placements", "Administrative Actions"].map((head) => <th key={head} scope="col" className="px-4 py-3 text-start font-semibold last:text-end">{t(head)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const Icon = item.status === "Terminated" ? Ban : COMPANY_ICONS[item.icon];
                  const percent = item.seats ? Math.round((item.placed / item.seats) * 100) : 0;
                  const ended = item.status === "Terminated";
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-4">
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconTone(item.status)}`}><Icon size={20} aria-hidden="true" /></span>
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-x-2"><span className={`font-semibold ${ended ? "text-ca-muted line-through" : ""}`}>{item.name}</span><code dir="ltr" className="rounded bg-ca-lav2 px-1.5 py-0.5 text-[11.5px] text-ca-muted">{item.ref}</code></p>
                            <p className={`text-[12px] ${ended ? "text-ca-red" : "text-[#444b5d]"}`}>{ended ? t(item.tag) : `${t(item.sector)} • ${t(item.tag)}`}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4"><Badge tone={TONES[item.status]} dot>{t(item.status)}</Badge></td>
                      <td className="px-4"><p className="font-semibold whitespace-nowrap">{t("{n} Seats", { n: item.seats })}</p><p className="text-[12px] text-ca-muted">{t(item.seatsNote)}</p></td>
                      <td className="w-52 px-4">
                        <p className="mb-1 flex justify-between gap-2 text-[12px]"><span className="text-ca-muted"><bdi dir="ltr"><b className="text-ca-ink">{item.placed}</b> / {item.seats}</bdi></span><span className={`font-semibold ${item.status === "Active" ? "text-ca-teal" : item.status === "Suspended" ? "text-ca-amber" : "text-ca-muted"}`}>{METER_NOTE[item.status] ? t(METER_NOTE[item.status]) : `${percent}%`}</span></p>
                        <Meter value={percent} label={t("Active Placements")} color={item.status === "Suspended" ? "bg-[#f59e0b]" : "bg-ca-teal"} />
                      </td>
                      <td className="px-4"><div className="flex justify-end gap-1">{actions(item)}</div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-ca-lav px-4 py-3 text-[13px]">
          <span>{t("Showing {n} partner affiliations across {sectors} industry sectors", { n: rows.length, sectors: new Set(rows.map((item) => item.sector)).size })}</span>
          <Pagination page={current} pages={pages} onChange={setPage} />
        </div>
      </Card>

      {dialog?.type === "form" && <CompanyForm company={target} onClose={close} onSave={saveDraft} />}
      {dialog?.type === "view" && (
        <Modal title={target.name} subtitle={target.ref} icon={COMPANY_ICONS[target.icon]} onClose={close}>
          <DetailList items={[["Sector", t(target.sector)], ["Contract Status", t(target.status)], ["Classification", t(target.tag)], ["Agreed Capacity", t("{n} Seats", { n: target.seats })], ["Active Placements", `${target.placed} / ${target.seats}`], ...(target.reason ? [["Reason for Action", target.reason]] : [])].map(([label, value]) => [t(label), value])} />
        </Modal>
      )}
      {dialog?.type === "suspend" && (
        <ReasonModal title={t("Suspend Corporate Partnership — {name}", { name: target.name })} subtitle={t("MoU registry reference: {ref}", { ref: target.ref })} icon={CirclePause}
          warningTitle={t("Academic Continuity Warning")} warning={t("Suspending this partner will immediately freeze new opportunity approvals and flag active intern placements for academic coordinator review.")}
          placeholder={t("Please provide formal regulatory justification for suspension as per University MoU Chapter 4...")} confirmLabel={t("Confirm Suspension")}
          onConfirm={(reason) => update({ status: "Suspended", seatsNote: "Frozen Agreement", reason }, "Partnership suspended in this demo list.")} onClose={close} />
      )}
      {dialog?.type === "terminate" && (
        <ReasonModal danger title={t("Terminate Corporate Partnership — {name}", { name: target.name })} subtitle={t("MoU registry reference: {ref}", { ref: target.ref })} icon={CircleX}
          warningTitle={t("Permanent Action Warning")} warning={t("Terminating this partner ends the MoU. Active interns must be reassigned to another company.")}
          placeholder={t("Please provide formal regulatory justification for termination...")} confirmLabel={t("Confirm Termination")}
          onConfirm={(reason) => update({ status: "Terminated", seats: 0, placed: 0, seatsNote: "Nullified MoU", tag: "Terminated by college administration", reason }, "Partnership terminated in this demo list.")} onClose={close} />
      )}
      {dialog?.type === "approve" && <Confirm title={t("Approve MoU — {name}", { name: target.name })} body={t("The company becomes an active partner with {n} seats.", { n: target.seats })} confirmLabel={t("Approve MoU")} variant="teal" icon={CircleCheck} onConfirm={() => update({ status: "Active" }, "MoU approved in this demo list.")} onClose={close} />}
      {dialog?.type === "reinstate" && <Confirm title={t("Reinstate {name}?", { name: target.name })} body={t("The partnership becomes active again and can receive new opportunity approvals.")} confirmLabel={t("Reinstate")} variant="teal" icon={Play} onConfirm={() => update({ status: "Active", seatsNote: "Reinstated Agreement", tag: target.tag === "Suspended for Mentor Reassignment" ? "Reinstated Partner" : target.tag, reason: undefined }, "Partnership reinstated in this demo list.")} onClose={close} />}
      <Toast message={toast} />
    </div>
  );
}
