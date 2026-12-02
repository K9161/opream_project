import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, CircleAlert, CircleHelp, CloudUpload, Copy, Download, EllipsisVertical, FileUp, ListChecks, ListOrdered, SearchX, Sheet, Trash2, X } from "lucide-react";
import { Badge, Button, Card, Confirm, EmptyState, Field, Meter, Modal, Pagination, SearchInput, Toast } from "./components/ui";
import { DEMO_FILE, buildDemoBatch } from "./data/importBatch";
import { initials } from "./data/demoNames";
import { useToast } from "./hooks/useToast";
import { useT } from "./i18n/useT";
import { downloadCsv, parseCsv } from "./utils/csv";
import { CATALOG_DEPARTMENTS, IMPORT_HEADERS, MAX_GPA, MIN_GPA, rowsFromCells, validateRows } from "./utils/importRules";

const PAGE_SIZE = 7;
const MAX_BYTES = 5 * 1024 * 1024;
const FIX_LABEL = { duplicate: "Resolve", department: "Assign" };
const INPUT = "w-full rounded-lg border border-ca-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ca-blue";

function formatSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function EditRowModal({ row, onClose, onSave }) {
  const { t } = useT();
  const [form, setForm] = useState(row);
  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const departments = CATALOG_DEPARTMENTS.includes(row.department) ? CATALOG_DEPARTMENTS : [row.department, ...CATALOG_DEPARTMENTS];
  return (
    <Modal title={t("Edit row")} subtitle={row.error ? t(row.error.text, row.error.values) : row.studentId} onClose={onClose} footer={<><Button variant="soft" onClick={onClose}>{t("Cancel")}</Button><Button variant="navy" type="submit" form="edit-row">{t("Save and validate")}</Button></>}>
      <form id="edit-row" onSubmit={(event) => { event.preventDefault(); onSave(form); }} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Student ID")}><input dir="ltr" className={INPUT} value={form.studentId} onChange={set("studentId")} /></Field>
          <Field label={t("Student name")}><input className={INPUT} value={form.name} onChange={set("name")} /></Field>
        </div>
        <Field label={t("Academic email")}><input dir="ltr" className={INPUT} value={form.email} onChange={set("email")} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Department")}><select className={INPUT} value={form.department} onChange={set("department")}>{departments.map((value) => <option key={value} value={value}>{t(value) || "—"}</option>)}</select></Field>
          <Field label={t("Cumulative GPA")}><input dir="ltr" inputMode="decimal" className={INPUT} value={form.gpa} onChange={set("gpa")} /></Field>
        </div>
      </form>
    </Modal>
  );
}

export default function BulkImport() {
  const { t } = useT();
  const inputRef = useRef(null);
  const [step, setStep] = useState(2);
  const [file, setFile] = useState(DEMO_FILE);
  const [rawRows, setRawRows] = useState(buildDemoBatch);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type, row }
  const [uploadError, setUploadError] = useState("");
  const [toast, showToast] = useToast();

  const rows = validateRows(rawRows);
  const errors = rows.filter((row) => row.error);
  const valid = rows.filter((row) => !row.error && !row.ignored);
  const ignored = rows.length - errors.length - valid.length;
  const rate = rows.length ? (valid.length / rows.length) * 100 : 0;
  const countType = (type) => errors.filter((row) => row.error.type === type).length;
  const known = [["lowGpa", "{n} Low GPA"], ["duplicate", "{n} Dupes"], ["department", "{n} Code"]];
  const others = errors.length - known.reduce((sum, [type]) => sum + countType(type), 0);
  const errorSummary = [...known.map(([type, label]) => [countType(type), label]), [others, "{n} Other"]].filter(([n]) => n).map(([n, label]) => t(label, { n })).join(t(", "));

  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) =>
    (view === "all" || (view === "errors" ? row.error : !row.error && !row.ignored)) &&
    (!needle || [row.studentId, row.name, row.department, row.error ? t(row.error.text, row.error.values) : ""].some((text) => text.toLowerCase().includes(needle)))
  );
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const shown = visible.slice(start, start + PAGE_SIZE);
  const close = () => setDialog(null);

  async function readFile(selected) {
    if (!selected) return;
    setUploadError("");
    const fail = (message) => { setUploadError(t(message)); showToast(t(message)); };
    // API: ملفات XLSX تُحلَّل على الخادم؛ ارفع الملف إلى endpoint الاستيراد واعرض نتيجته هنا.
    if (!/\.csv$/i.test(selected.name)) return fail("Only CSV can be read for now. XLSX needs the import API.");
    if (selected.size > MAX_BYTES) return fail("The file must be 5 MB or smaller.");
    let parsed;
    try {
      parsed = rowsFromCells(parseCsv(await selected.text()));
    } catch {
      return fail("The file could not be read.");
    }
    if (parsed.error) return fail(parsed.error);
    setFile({ name: selected.name, size: formatSize(selected.size), time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }), demo: false });
    setRawRows(parsed.rows);
    setQuery("");
    setView("all");
    setPage(1);
    setStep(2);
  }

  const patchRow = (key, changes) => setRawRows((previous) => previous.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  function saveRow({ key, studentId, name, email, department, gpa }) {
    patchRow(key, { studentId: studentId.trim(), name: name.trim(), email: email.trim(), department, gpa: String(gpa).trim() });
    close();
    showToast(t("Row updated and validated again."));
  }
  function discard() {
    setFile(null);
    setRawRows([]);
    setStep(1);
    close();
  }

  const downloadTemplate = () => downloadCsv("students-import-template.csv", IMPORT_HEADERS, [["STD-000001", "Student Name", "student@student.ksu.edu.sa", CATALOG_DEPARTMENTS[0], "3.50"]]);
  const steps = [
    ["Source Upload", file?.name || t("No file selected"), CloudUpload],
    ["Data Validation & Parsing", t("{rows} rows evaluated • {flags} flags", { rows: rows.length, flags: errors.length }), ListChecks],
    ["Commit to Database", t(step === 3 ? "Waiting for the import API" : "Enrollment IDs generation"), Check],
  ];

  return (
    <div className="space-y-5">
      <input ref={inputRef} type="file" accept=".csv,text/csv" aria-label={t("Choose file")} className="sr-only" tabIndex={-1} onChange={(event) => { readFile(event.target.files?.[0]); event.target.value = ""; }} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px]">{t("Academic Registry")} / <Link to="/college-admin/students" className="text-ca-ink hover:underline">{t("Students")}</Link> / <b>{t("Bulk Import Students")}</b></p>
          <h1 className="flex flex-wrap items-center gap-3 text-[26px] font-semibold"><span className="h-6 w-1.5 rounded bg-ca-navy" aria-hidden="true" />{t("Student Cohort Ingestion Engine")}<Badge tone="mint">{t("CCIS System 2024")}</Badge></h1>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="pale" icon={Download} onClick={downloadTemplate}>{t("Download Official Template (.CSV)")}</Button><Button variant="soft" icon={CircleHelp} onClick={() => setDialog({ type: "rules" })}>{t("Validation Rules")}</Button></div>
      </div>

      <Card as="ol" className="grid gap-5 p-5 md:grid-cols-3">
        {steps.map(([title, note, Icon], index) => {
          const n = index + 1;
          const state = n < step ? "done" : n === step ? "current" : "next";
          const StepIcon = state === "done" ? Check : Icon;
          return (
            <li key={title} aria-current={state === "current" ? "step" : undefined} className="flex min-w-0 items-center gap-4">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-semibold ${state === "done" ? "bg-ca-teal text-white" : state === "current" ? "bg-ca-navy text-white ring-4 ring-ca-lav2" : "bg-ca-lav text-ca-muted"}`}>{state === "next" ? `0${n}` : <StepIcon size={18} aria-hidden="true" />}</span>
              <div className="min-w-0"><p className={`text-[12px] font-semibold uppercase ${state === "done" ? "text-ca-teal" : state === "current" ? "text-ca-navy" : "text-ca-muted"}`}>{t("Step 0{n} • {state}", { n, state: t(state === "done" ? "Finished" : state === "current" ? "In Progress" : "Next") })}</p><p className={`font-semibold ${state === "current" ? "text-ca-navy" : state === "next" ? "text-ca-muted" : ""}`}>{t(title)}</p><p className="truncate text-[12px] text-[#444b5d]">{note}</p></div>
            </li>
          );
        })}
      </Card>

      {step === 1 && (
        <Card className="p-5">
          <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); readFile(event.dataTransfer.files?.[0]); }} className="rounded-xl border-2 border-dashed border-[#c5cdf5] bg-ca-lav/50">
            <EmptyState icon={CloudUpload} title={t("Upload the student file")} body={t("Drop a CSV file here or choose one. Maximum size: 5 MB.")}><Button variant="navy" icon={FileUp} onClick={() => inputRef.current?.click()}>{t("Choose file")}</Button></EmptyState>
          </div>
          {uploadError && <p role="alert" className="mt-3 text-[14px] font-medium text-ca-red">{uploadError}</p>}
        </Card>
      )}

      {step === 3 && (
        <Card><EmptyState icon={Check} title={t("{n} records are ready to import", { n: valid.length })} body={t("Nothing was saved. Saving to the database starts when the import API is connected.")}><Button variant="soft" icon={ArrowLeft} onClick={() => setStep(2)}>{t("Back to validation")}</Button></EmptyState></Card>
      )}

      {step === 2 && (
        <>
          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-ca-lav p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#d9e2ff] text-ca-navy"><Sheet size={21} aria-hidden="true" /></span>
            <div className="min-w-48 flex-1"><p className="flex flex-wrap items-center gap-2 font-semibold"><bdi dir="ltr">{file.name}</bdi><Badge>{file.size}</Badge><Badge tone="mint">{t("Parsed Successfully")}</Badge>{file.demo && <Badge tone="blue">{t("Demo")}</Badge>}</p><p className="text-[12px] text-[#444b5d]">{t("Uploaded today at {time}", { time: file.time })}</p></div>
            <div className="flex flex-wrap gap-2"><Button icon={FileUp} onClick={() => inputRef.current?.click()}>{t("Re-upload New File")}</Button><Button variant="dangerGhost" icon={Trash2} onClick={() => setDialog({ type: "discard" })}>{t("Discard")}</Button></div>
          </div>
          {uploadError && <p role="alert" className="text-[14px] font-medium text-ca-red">{uploadError}</p>}

          <div className="grid gap-4 lg:grid-cols-[2fr_1fr_1fr]">
            <Card className="flex flex-col justify-between gap-5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[12px] font-medium tracking-wide text-ca-muted uppercase">{t("Validation Health")}</p><h2 className="text-[20px] font-semibold">{t("Batch Integrity Assessment")}</h2></div><Badge tone="lav">{t("{n}% Pass Rate", { n: rate.toFixed(1) })}</Badge></div>
              <div><p className="mb-1 flex flex-wrap justify-between gap-2 text-[12px] font-medium"><span>{t("{n} Valid Records", { n: valid.length })}{ignored > 0 && ` · ${t("{n} Ignored", { n: ignored })}`}</span><span className="text-ca-red">{t("{n} Requiring Remediation", { n: errors.length })}</span></p><Meter value={rate} label={t("Validation Health")} track={errors.length ? "bg-ca-red" : "bg-ca-lav2"} className="h-2.5" /></div>
            </Card>
            <Card className="p-5"><div className="flex items-center justify-between"><p className="text-[12px] font-medium tracking-wide text-ca-muted uppercase">{t("Total Rows")}</p><span className="rounded-md bg-ca-lav2 p-2 text-ca-navy"><ListOrdered size={16} aria-hidden="true" /></span></div><p className="mt-2 text-[32px] leading-tight font-bold">{rows.length}</p><p className="mt-2 flex items-center gap-1.5 text-[12px] text-ca-teal"><Check size={14} aria-hidden="true" />{t("Schema structure verified")}</p></Card>
            <Card className="p-5"><div className="flex items-center justify-between"><p className={`text-[12px] font-semibold tracking-wide uppercase ${errors.length ? "text-ca-red" : "text-ca-teal"}`}>{t(errors.length ? "Action Required" : "No action needed")}</p><span className="rounded-md bg-[#ffdad6] p-2 text-ca-red"><CircleAlert size={16} aria-hidden="true" /></span></div><p className={`mt-2 text-[32px] leading-tight font-bold ${errors.length ? "text-ca-red" : "text-ca-teal"}`}>{t("{n} Errors", { n: errors.length })}</p><p className="text-[12px]">{errorSummary}</p><p className="mt-1 text-[12px] text-ca-muted">{t("Invalid rows will be excluded on import")}</p></Card>
          </div>

          <Card>
            <div className="flex flex-wrap items-center gap-3 p-4">
              <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder={t("Search by student ID, student name, major, or error reason...")} className="min-w-56 flex-1" />
              <div role="group" aria-label={t("Filter rows")} className="flex flex-wrap rounded-lg bg-ca-lav2 p-1 text-[13px] font-semibold">
                {[["all", t("All Records ({n})", { n: rows.length })], ["errors", t("Errors Only ({n})", { n: errors.length })], ["valid", t("Valid ({n})", { n: valid.length })]].map(([key, label]) => <button key={key} type="button" aria-pressed={view === key} onClick={() => { setView(key); setPage(1); }} className={`rounded-md px-3 py-1.5 ${view === key ? "bg-white text-ca-navy shadow-sm" : key === "errors" ? "text-ca-red" : "text-[#444b5d]"}`}>{label}</button>)}
              </div>
            </div>
            {shown.length === 0 ? <EmptyState icon={SearchX} title={t("No rows match.")} /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-[14px]">
                  <thead className="bg-ca-lav text-[12px] tracking-wide text-ca-muted uppercase"><tr>{["State", "Student ID", "Student", "Department / Major", "Cumulative GPA", "Validation Status", "Row Actions"].map((head) => <th key={head} scope="col" className="px-4 py-3 text-start font-semibold last:text-end">{t(head)}</th>)}</tr></thead>
                  <tbody>
                    {shown.map((row) => {
                      const { error } = row;
                      const ErrorIcon = error?.type === "duplicate" ? Copy : CircleAlert;
                      return (
                        <tr key={row.key} className={`border-b border-ca-lav ${error ? "bg-[#fff0ee]" : ""} ${row.ignored ? "opacity-60" : ""}`}>
                          <td className="px-4 py-3"><span role="img" aria-label={t(row.ignored ? "Ignored" : error ? "Error" : "Valid")} className={`inline-flex rounded-full px-2 py-0.5 ${row.ignored ? "bg-slate-200 text-slate-600" : error ? "bg-ca-red text-white" : "bg-ca-mint text-ca-teal"}`}>{error || row.ignored ? <X size={13} /> : <Check size={13} />}</span></td>
                          <td className={`px-4 font-semibold whitespace-nowrap ${error?.type === "duplicate" ? "text-ca-red" : "text-ca-navy"}`}><bdi dir="ltr">{row.studentId || "—"}</bdi>{error?.type === "duplicate" && <span className="block text-[12px]">{t("[Dupe]")}</span>}</td>
                          <td className="px-4"><div className="flex items-center gap-2"><span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ca-lav2 text-[11.5px] font-bold text-ca-navy">{initials(row.name)}</span><div><p>{row.name || "—"}</p><p className="text-[12px] text-ca-muted">{row.email}</p></div></div></td>
                          <td className={`px-4 ${error?.type === "department" ? "text-ca-red" : "text-[#444b5d]"}`}>{t(row.department)}{error?.type === "department" && ` (${t("Unknown")})`}</td>
                          <td className="px-4">{error?.type === "lowGpa" ? <span className="rounded bg-[#ffdad6] px-1.5 py-0.5 text-[12px] font-semibold text-ca-red">{row.gpa} [{t("Flagged")}]</span> : row.gpa}</td>
                          <td className="max-w-60 px-4 text-[12px]">{row.ignored ? <span className="text-ca-muted">{t("Ignored")}</span> : error ? <span className="my-2 inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-ca-red"><ErrorIcon size={15} className="shrink-0" aria-hidden="true" />{t(error.text, error.values)}</span> : <span className="flex items-center gap-1.5 text-ca-teal"><span className="h-1.5 w-1.5 rounded-full bg-ca-teal" />{t("Ready for Ingestion")}</span>}</td>
                          <td className="px-4 text-end text-[13px] font-semibold">
                            {row.ignored ? <button type="button" className="text-ca-navy underline" onClick={() => patchRow(row.key, { ignored: false })}>{t("Restore")}</button>
                              : error ? <span className="inline-flex flex-col items-end"><button type="button" className="text-ca-navy underline" onClick={() => setDialog({ type: "edit", row })}>{t(FIX_LABEL[error.type] || "Edit")}</button><button type="button" className="text-ca-red" onClick={() => patchRow(row.key, { ignored: true })}>{t("Ignore")}</button></span>
                                : <button type="button" aria-label={t("Edit {name}", { name: row.name })} className="rounded p-1 hover:bg-ca-lav" onClick={() => setDialog({ type: "edit", row })}><EllipsisVertical size={16} /></button>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-[13px]"><span>{t("Showing {from}–{to} of {total} rows (Page {page} of {pages})", { from: shown.length ? start + 1 : 0, to: start + shown.length, total: visible.length, page: current, pages })}</span><Pagination page={current} pages={pages} onChange={setPage} /></div>
          </Card>

          <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ca-line bg-white p-4 shadow-lg">
            <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] font-semibold"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-ca-teal" />{t("{n} Valid rows", { n: valid.length })} <span className="text-[12px] text-ca-teal">{t("ready to commit")}</span></span><span className="flex items-center gap-2 text-ca-red"><span className="h-2.5 w-2.5 rounded-full bg-ca-red" />{t("{n} Errors flagged", { n: errors.length })} <span className="text-[12px] font-normal text-ca-muted">{t("(auto-skipped if continued)")}</span></span></p>
            <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => setDialog({ type: "discard" })}><ArrowLeft size={16} className="rtl:rotate-180" aria-hidden="true" />{t("Back to Upload")}</Button><Button variant="navy" icon={CloudUpload} disabled={!valid.length} onClick={() => setDialog({ type: "commit" })}>{t("Confirm Import ({n} Students)", { n: valid.length })}</Button></div>
          </div>
        </>
      )}

      {dialog?.type === "edit" && <EditRowModal row={dialog.row} onClose={close} onSave={saveRow} />}
      {dialog?.type === "discard" && <Confirm title={t("Discard this batch?")} body={t("The parsed rows and your corrections will be removed.")} confirmLabel={t("Discard")} variant="dangerSolid" icon={Trash2} onConfirm={discard} onClose={close} />}
      {dialog?.type === "commit" && <Confirm title={t("Import {n} students?", { n: valid.length })} body={t("{n} rows with errors will be skipped.", { n: errors.length })} confirmLabel={t("Confirm Import ({n} Students)", { n: valid.length })} icon={CloudUpload} onConfirm={() => { setStep(3); close(); }} onClose={close} />}
      {dialog?.type === "rules" && (
        <Modal title={t("Validation Rules")} icon={ListChecks} onClose={close}>
          <ul className="list-disc space-y-2 ps-5 text-[14px]">
            <li>{t("Columns: {names}", { names: IMPORT_HEADERS.join(", ") })}</li>
            <li>{t("Student ID and name are required")}</li>
            <li>{t("Student IDs must be unique in the file")}</li>
            <li>{t("The academic email must be valid")}</li>
            <li>{t("The department must be one of: {names}", { names: CATALOG_DEPARTMENTS.join(", ") })}</li>
            <li>{t("GPA must be a number from 0 to {max}", { max: MAX_GPA })}</li>
            <li>{t("GPA below minimum threshold ({min} required)", { min: MIN_GPA.toFixed(2) })}</li>
          </ul>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
