import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Archive, Download, Ellipsis, Plus, SearchX, Upload, UserRound } from "lucide-react";
import { Badge, Button, Card, Confirm, DetailList, EmptyState, Field, Modal, Pagination, SearchInput, Select, Toast } from "./components/ui";
import { ARCHIVED_COUNT, DEPARTMENTS, ELIGIBILITY, LEVELS, PLACEMENT, SEASON, buildDemoStudents } from "./data/students";
import { useToast } from "./hooks/useToast";
import { useT } from "./i18n/useT";
import { downloadCsv } from "./utils/csv";

const PAGE_SIZE = 6;
const ALL = "All";
const TONES = { Eligible: "green", "Not Eligible": "red", "In review": "amber", Placed: "green", "In progress": "blue", "Not placed": "amber" };
const NO_FILTERS = { query: "", department: ALL, level: ALL, eligibility: ALL, placement: ALL };
const INPUT = "w-full rounded-lg border border-ca-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ca-blue";

function AddStudentModal({ students, onClose, onAdd }) {
  const { t } = useT();
  const [form, setForm] = useState({ name: "", id: "", email: "", department: DEPARTMENTS[0], level: "8" });
  const [errors, setErrors] = useState({});
  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }));

  function submit(event) {
    event.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = t("Student name is required.");
    if (!/^\d{8}$/.test(form.id.trim())) found.id = t("University ID must be 8 digits.");
    else if (students.some((item) => item.id === form.id.trim())) found.id = t("This University ID already exists.");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = t("Enter a valid academic email.");
    setErrors(found);
    if (Object.keys(found).length) return;
    // API: أرسل POST لإنشاء حساب الطالب، وأضفه للقائمة بعد نجاح الخادم فقط.
    onAdd({ ...form, name: form.name.trim(), id: form.id.trim(), email: form.email.trim(), season: SEASON, eligibility: "In review", placement: "Not placed", pending: true });
  }

  return (
    <Modal title={t("Add Student")} icon={UserRound} onClose={onClose} footer={<><Button variant="soft" onClick={onClose}>{t("Cancel")}</Button><Button variant="blue" type="submit" form="add-student">{t("Add Student")}</Button></>}>
      <form id="add-student" noValidate onSubmit={submit} className="space-y-4">
        <Field label={t("Student name")} required error={errors.name}><input className={INPUT} maxLength={100} value={form.name} onChange={(e) => set("name")(e.target.value)} /></Field>
        <Field label={t("University ID")} required error={errors.id}><input dir="ltr" inputMode="numeric" maxLength={8} className={INPUT} value={form.id} onChange={(e) => set("id")(e.target.value)} /></Field>
        <Field label={t("Academic email")} required error={errors.email}><input dir="ltr" type="email" maxLength={100} className={INPUT} value={form.email} onChange={(e) => set("email")(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Department")}><Select className={INPUT} value={form.department} onChange={set("department")} options={DEPARTMENTS.map((value) => ({ value, label: t(value) }))} /></Field>
          <Field label={t("Level")}><Select className={INPUT} value={form.level} onChange={set("level")} options={LEVELS} /></Field>
        </div>
      </form>
    </Modal>
  );
}

function ManageStudentModal({ student, onClose, onSave, onArchive }) {
  const { t } = useT();
  const [eligibility, setEligibility] = useState(student.eligibility);
  const [placement, setPlacement] = useState(student.placement);
  return (
    <Modal
      title={t("Manage student")} subtitle={`${student.name} · ${student.id}`} icon={UserRound} onClose={onClose}
      footer={<><Button variant="danger" icon={Archive} onClick={onArchive}>{t("Archive student")}</Button><Button variant="blue" onClick={() => onSave({ ...student, eligibility, placement })}>{t("Save changes")}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Eligibility")}><Select className={INPUT} value={eligibility} onChange={setEligibility} options={ELIGIBILITY.map((value) => ({ value, label: t(value) }))} /></Field>
        <Field label={t("Placement")}><Select className={INPUT} value={placement} onChange={setPlacement} options={PLACEMENT.map((value) => ({ value, label: t(value) }))} /></Field>
      </div>
    </Modal>
  );
}

export default function StudentManagement() {
  const { t } = useT();
  const navigate = useNavigate();
  const [students, setStudents] = useState(buildDemoStudents);
  const [archived, setArchived] = useState(ARCHIVED_COUNT);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type: "add" | "view" | "manage" | "archive", student }
  const [toast, showToast] = useToast();

  const setFilter = (key) => (value) => { setFilters((previous) => ({ ...previous, [key]: value })); setPage(1); };
  const query = filters.query.trim().toLowerCase();
  const visible = students.filter((item) =>
    (!query || [item.name, item.id, item.email].some((text) => text.toLowerCase().includes(query))) &&
    ["department", "level", "eligibility", "placement"].every((key) => filters[key] === ALL || item[key] === filters[key])
  );
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = visible.slice(start, start + PAGE_SIZE);
  const count = (key, value) => students.filter((item) => item[key] === value).length;
  const number = (value) => value.toLocaleString("en-US");
  const close = () => setDialog(null);
  const options = (values) => [ALL, ...values].map((value) => ({ value, label: t(value) }));

  function addStudent(student) {
    setStudents((previous) => [student, ...previous]);
    setFilters(NO_FILTERS);
    setPage(1);
    close();
    showToast(t("Student added to this demo list."));
  }
  function saveStudent(student) {
    // API: أرسل PATCH لحالة الأهلية والتعيين؛ الخادم هو مصدر القرار.
    setStudents((previous) => previous.map((item) => (item.id === student.id ? student : item)));
    close();
    showToast(t("Student updated in this demo list."));
  }
  function archiveStudent() {
    // API: أرسل طلب الأرشفة ثم أزل الطالب بعد نجاح الخادم.
    setStudents((previous) => previous.filter((item) => item.id !== dialog.student.id));
    setArchived((previous) => previous + 1);
    close();
    showToast(t("Student archived in this demo list."));
  }
  function exportStudents() {
    downloadCsv("students.csv", ["Student name", "University ID", "Academic email", "Department", "Level", "Season", "Eligibility", "Placement"].map((head) => t(head)),
      visible.map((item) => [item.name, item.id, item.email, t(item.department), item.level, t(item.season), t(item.eligibility), t(item.placement)]));
  }

  const stats = [
    ["Total students", students.length, ""], ["Eligible this season", count("eligibility", "Eligible"), "text-[#00704a]"],
    ["Pending review", count("eligibility", "In review"), ""], ["Placed students", count("placement", "Placed"), ""],
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[13px] font-semibold text-ca-blue uppercase">{t("Student Administration")}</p>
        <h1 className="text-[28px]">{t("Student management")}</h1>
        <p className="mt-1 text-[14px] text-ca-muted">{t("Create student accounts and manage seasonal eligibility and placements.")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, color]) => (
          <Card key={label} as="div" className="border border-ca-line p-4"><p className="text-[13px] font-medium text-ca-muted">{t(label)}</p><p className={`text-[28px] ${color}`}>{number(value)}</p></Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <Button variant="blue" icon={Plus} onClick={() => setDialog({ type: "add" })}>{t("Add Student")}</Button>
          <Button icon={Upload} onClick={() => navigate("/college-admin/bulk-import")}>{t("Import Students")}</Button>
          <Button icon={Download} disabled={!visible.length} onClick={exportStudents}>{t("Export")}</Button>
        </div>
        <p className="text-[14px] text-ca-muted">{t("Active students {n}", { n: number(students.length) })}<span className="mx-3">|</span>{t("Archived {n}", { n: archived })}</p>
      </div>

      <Card as="div" className="grid items-end gap-3 border border-ca-line p-4 sm:grid-cols-2 lg:grid-cols-5 2xl:grid-cols-[minmax(340px,2.6fr)_repeat(5,minmax(0,1fr))]">
        <SearchInput value={filters.query} onChange={setFilter("query")} placeholder={t("Search name, University ID, or academic email")} className="sm:col-span-2 lg:col-span-5 2xl:col-span-1" />
        <Field label={t("Season")}><Select className={INPUT} value={SEASON} onChange={() => {}} options={[{ value: SEASON, label: t(SEASON) }]} /></Field>
        <Field label={t("Department")}><Select className={INPUT} value={filters.department} onChange={setFilter("department")} options={options(DEPARTMENTS)} /></Field>
        <Field label={t("Level")}><Select className={INPUT} value={filters.level} onChange={setFilter("level")} options={options(LEVELS)} /></Field>
        <Field label={t("Eligibility")}><Select className={INPUT} value={filters.eligibility} onChange={setFilter("eligibility")} options={options(ELIGIBILITY)} /></Field>
        <Field label={t("Placement")}><Select className={INPUT} value={filters.placement} onChange={setFilter("placement")} options={options(PLACEMENT)} /></Field>
      </Card>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t("No students match these filters.")}><Button onClick={() => { setFilters(NO_FILTERS); setPage(1); }}>{t("Clear filters")}</Button></EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-[14px]">
              <thead className="bg-[#e8f0fe] text-[13px] text-ca-muted">
                <tr>{["Student name", "University ID", "Academic email", "Department", "Level", "Season", "Eligibility", "Placement", "Actions"].map((head) => <th key={head} scope="col" className="px-3 py-3.5 text-start font-medium first:ps-5">{t(head)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-b border-ca-line hover:bg-[#f6f9ff]">
                    <td className="py-4 ps-5 pe-3 font-semibold">{item.name}{item.pending && <span className="block text-[12px] font-normal text-ca-amber">{t("Pending Activation")}</span>}</td>
                    <td className="px-3 text-ca-muted">{item.id}</td>
                    <td className="px-3 text-ca-muted">{item.email}</td>
                    <td className="px-3 text-ca-muted">{t(item.department)}</td>
                    <td className="px-3 text-ca-muted">{item.level}</td>
                    <td className="px-3 text-ca-muted">{t(item.season)}</td>
                    <td className="px-3"><Badge tone={TONES[item.eligibility]} square className="min-w-24">{t(item.eligibility)}</Badge></td>
                    <td className="px-3"><Badge tone={TONES[item.placement]} square className="min-w-24">{t(item.placement)}</Badge></td>
                    <td className="px-3 whitespace-nowrap">
                      <button type="button" onClick={() => setDialog({ type: "view", student: item })} className="px-1 py-1 font-medium text-ca-blue hover:underline">{t("View")}</button>
                      <button type="button" aria-label={t("Manage {name}", { name: item.name })} onClick={() => setDialog({ type: "manage", student: item })} className="ms-1 rounded p-1 align-middle text-ca-blue hover:bg-ca-lav2"><Ellipsis size={17} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] font-semibold text-ca-muted">
            <span>{t("Showing {from}–{to} of {total} students", { from: start + 1, to: start + rows.length, total: number(visible.length) })}</span>
            <div className="flex items-center gap-4"><Pagination page={current} pages={pages} onChange={setPage} /><span className="text-ca-blue">{t("{n} / page", { n: PAGE_SIZE })}</span></div>
          </div>
        )}
      </Card>

      {dialog?.type === "add" && <AddStudentModal students={students} onClose={close} onAdd={addStudent} />}
      {dialog?.type === "view" && (
        <Modal title={dialog.student.name} subtitle={dialog.student.id} icon={UserRound} onClose={close}>
          <DetailList items={[["Academic email", dialog.student.email], ["Department", t(dialog.student.department)], ["Level", dialog.student.level], ["Season", t(dialog.student.season)], ["Eligibility", t(dialog.student.eligibility)], ["Placement", t(dialog.student.placement)]].map(([label, value]) => [t(label), value])} />
        </Modal>
      )}
      {dialog?.type === "manage" && <ManageStudentModal student={dialog.student} onClose={close} onSave={saveStudent} onArchive={() => setDialog({ type: "archive", student: dialog.student })} />}
      {dialog?.type === "archive" && <Confirm title={t("Archive {name}?", { name: dialog.student.name })} body={t("The student will leave the active list for this season.")} confirmLabel={t("Archive student")} variant="dangerSolid" icon={Archive} onConfirm={archiveStudent} onClose={close} />}
      <Toast message={toast} />
    </div>
  );
}
