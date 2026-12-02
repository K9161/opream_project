import { useState } from "react";
import { CheckCircle2, ClipboardList, Clock3, Filter, Search, Star, Upload, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { tasksApi, useApi } from "../api";
import { loadStudentTraining, taskRows } from "../api/training";
import ApiState from "../Component/ApiState";

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

const text = {
  en: {
    eyebrow: "Academic hub / Student workspace / My tasks", title: "My Tasks & Assignments",
    subtitle: "Submit required engineering deliverables and review mentor grading rollups.",
    filter: "Filter", submit: "Submit Task", total: "Total assigned", cohort: "Cohort & Engineering Syllabus",
    completed: "Completed", evaluated: "Tasks Evaluated", pending: "Pending submission", activeCap: "Active",
    dueSoon: "1 Due in 48 hours", average: "Average graded score", above: "above cohort mean",
    urgent: "URGENT", submitDeliverable: "Submit Deliverable", resubmit: "Re-submit", viewEval: "View Evaluation",
    assigned: "Assigned Deliverables", records: "records", search: "Search tasks, tags, rubrics...",
    taskTitle: "Task title & specification", dueDate: "Due date", weight: "Weight", status: "Status", grade: "Grade / score", action: "Action",
    showing: "Showing 1 to 5 of 8 assigned deliverables",
    modalEyebrow: "Academic milestone submission", modalTitle: "Submit Task Deliverable",
    notes: "Submission Notes & Architectural Summary", notesPlaceholder: "Describe your technical implementation, architecture decisions, and any known limitations...",
    notesHelp: "Include deployment commands, Helm parameter overrides, or test namespaces used.",
    url: "Repository / Webhook URL", urlHelp: "Must be accessible by assigned workplace mentors and academic evaluators.",
    artifacts: "Deliverable Artifacts & Verification Evidence", drop: "Upload archive or documentation (ZIP, PDF, max 25MB)",
    dropHelp: "Drag and drop files here, or browse local workspace", certify: "I certify that this submission represents my original engineering work under the institutional honour code and company internship guidelines.",
    cancel: "Cancel", confirmSubmit: "Confirm & Submit Deliverable",
  },
  ar: {
    eyebrow: "المركز الأكاديمي / مساحة الطالب / مهامي", title: "مهامي وتكليفاتي",
    subtitle: "قدّم التسليمات الهندسية المطلوبة وراجع درجات المشرف.",
    filter: "تصفية", submit: "تقديم مهمة", total: "إجمالي المهمات", cohort: "دفعة ومنهج هندسي",
    completed: "مكتملة", evaluated: "مهمة تم تقييمها", pending: "بانتظار التسليم", activeCap: "نشطة",
    dueSoon: "واحدة مستحقة خلال 48 ساعة", average: "متوسط الدرجات", above: "أعلى من متوسط الدفعة",
    urgent: "عاجل", submitDeliverable: "تسليم", resubmit: "إعادة تسليم", viewEval: "عرض التقييم",
    assigned: "التسليمات المسندة", records: "سجل", search: "ابحث في المهام والوسوم والمعايير...",
    taskTitle: "عنوان المهمة والمواصفات", dueDate: "تاريخ الاستحقاق", weight: "الوزن", status: "الحالة", grade: "الدرجة", action: "الإجراء",
    showing: "عرض 1 إلى 5 من أصل 8 تسليمات",
    modalEyebrow: "تسليم مرحلة أكاديمية", modalTitle: "تسليم مهمة",
    notes: "ملاحظات التسليم والملخص المعماري", notesPlaceholder: "اشرح التنفيذ التقني والقرارات المعمارية وأي قيود معروفة...",
    notesHelp: "أدرج أوامر النشر أو معاملات Helm أو مساحات الاختبار المستخدمة.",
    url: "رابط المستودع / الويب هوك", urlHelp: "يجب أن يكون متاحًا لمشرفي العمل والمقيّمين الأكاديميين.",
    artifacts: "المرفقات وأدلة التحقق", drop: "ارفع أرشيفًا أو مستندًا (ZIP، PDF، بحد أقصى 25 ميجابايت)",
    dropHelp: "اسحب الملفات هنا أو تصفح مساحة العمل", certify: "أقر بأن هذا التسليم يمثل عملي الهندسي الأصلي وفق ميثاق الشرف الجامعي وإرشادات تدريب الشركة.",
    cancel: "إلغاء", confirmSubmit: "تأكيد وتسليم",
  },
};

function StatusBadge({ status }) {
  const map = { Pending: "bg-rose-50 text-rose-700", Submitted: "bg-blue-50 text-blue-700", Graded: "bg-teal-50 text-teal-700" };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${map[status] || map.Pending}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}

export default function MyTasks() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [openTask, setOpenTask] = useState(null);
  const [notes, setNotes] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [certified, setCertified] = useState(false);
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { data: bundle, loading, error, reload } = useApi(loadStudentTraining, []);
  const [filterOpen, setFilterOpen] = useState(false);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }

  const TASKS = bundle ? taskRows(bundle, language) : [];
  const STATUSES = ["Pending", "Submitted", "Graded"];
  const rows = TASKS.filter((task) => !query || (STATUSES.includes(query) ? task.status === query : task.title.toLowerCase().includes(query.toLowerCase())));
  const urgent = TASKS.find((task) => task.urgent) || TASKS.find((task) => task.status === "Pending") || TASKS[0];
  const graded = TASKS.filter((task) => task.grade !== null);
  const avgScore = graded.length ? (graded.reduce((sum, task) => sum + (task.grade / task.maxScore) * 100, 0) / graded.length).toFixed(1) : "—";
  const pendingCount = TASKS.filter((task) => task.status === "Pending").length;
  const dueSoonCount = TASKS.filter((task) => task.urgent).length;

  function openSubmit(task) {
    setOpenTask(task);
    setNotes(""); setUrl(""); setFile(null); setCertified(false);
  }

  async function confirmSubmit() {
    if (!certified || !openTask) return;
    setSubmitError("");
    setSubmitting(true);
    try {
      // POST /api/tasks/:id/submissions takes { kind, value }.
      if (url.trim()) await tasksApi.submit(openTask.id, "link", url.trim());
      else if (file) await tasksApi.submit(openTask.id, "file", await readAsDataUrl(file));
      else await tasksApi.submit(openTask.id, "text", notes.trim());
      setOpenTask(null);
      notify(language === "ar" ? "تم تسليم المهمة" : "Task submitted");
      reload();
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || error) return <section className="mx-auto w-full max-w-7xl"><ApiState loading={loading} error={error} onRetry={reload} /></section>;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1>
          <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex gap-2"><button type="button" onClick={() => setFilterOpen(!filterOpen)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Filter size={14} />{t.filter}</button><button type="button" disabled={!urgent} onClick={() => openSubmit(urgent)} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Upload size={14} />{t.submit}</button></div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.total}</p><ClipboardList size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{TASKS.length}</p><p className="mt-1 text-[10px] text-slate-500">Tasks • {t.cohort}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.completed}</p><CheckCircle2 size={14} className="text-teal-600" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{graded.length}</p><div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${TASKS.length ? (graded.length / TASKS.length) * 100 : 0}%` }} /></div><p className="mt-1 text-[10px] text-slate-500">{t.evaluated}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.pending}</p><Clock3 size={14} className="text-rose-600" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{pendingCount}</p><p className="mt-1 text-[10px] text-slate-600">{t.activeCap}{dueSoonCount > 0 && <> • <span className="text-rose-600">{language === "ar" ? `${dueSoonCount} خلال 48 ساعة` : `${dueSoonCount} due in 48 hours`}</span></>}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.average}</p><Star size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-blue-700">{avgScore} <span className="text-xs text-slate-500">/ 100</span></p></div>
      </div>

      {urgent && <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ClipboardList size={22} /></span>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded bg-rose-50 px-2 py-0.5 text-[9px] font-bold text-rose-700">{t.urgent}</span><span className="text-[10px] text-slate-500">#{urgent.number}</span></div><h2 className="mt-1 text-sm font-bold text-slate-900">{urgent.title}</h2><p className="mt-1 text-[11px] leading-5 text-slate-500">{urgent.desc}</p></div>
        <div className="text-end"><p className="text-[10px] font-bold uppercase text-slate-500">{t.dueDate}</p><p className="mt-1 text-xs font-bold text-slate-900">{urgent.due}</p><p className="text-[10px] text-rose-600">{urgent.deadline}{urgent.hoursLeft !== null && ` • ${urgent.hoursLeft} ${language === "ar" ? "ساعة" : "hours"}`}</p></div>
        <button type="button" onClick={() => openSubmit(urgent)} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">{t.submitDeliverable}</button>
      </div>}

      {filterOpen && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-[10px]"><span className="font-semibold text-blue-800">{t.filter}:</span>{["All", "Pending", "Submitted", "Graded"].map((status) => <button key={status} type="button" onClick={() => { setQuery(status === "All" ? "" : status); notify(`${t.filter}: ${status}`); }} className="rounded-full bg-white px-3 py-1.5 font-semibold text-blue-700 hover:bg-blue-100">{status}</button>)}</div>}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><h2 className="text-sm font-bold text-slate-900">{t.assigned} <span className="ms-1 text-[11px] font-normal text-slate-500">{rows.length} {t.records}</span></h2><label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-56 bg-transparent text-xs text-slate-700 outline-none" /></label></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-start text-xs">
            <thead className="bg-slate-50 text-slate-500"><tr>{[t.taskTitle, t.dueDate, t.weight, t.status, t.grade, t.action].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
            <tbody>
              {rows.map((task) => {
                const isSubmitted = task.status === "Submitted";
                return (
                  <tr key={task.id} className="border-t border-slate-100">
                    <td className="px-4 py-4"><p className="font-semibold text-slate-900">{task.title}</p><p className="mt-1 text-[11px] text-slate-500">{task.desc}</p></td>
                    <td className="px-4 py-4"><span className="block font-semibold text-slate-800">{task.due}</span><span className={`block text-[10px] ${task.dueNote.includes("days") ? "text-rose-600" : "text-teal-700"}`}>{task.dueNote}</span></td>
                    <td className="px-4 py-4"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{task.weight}</span></td>
                    <td className="px-4 py-4"><StatusBadge status={isSubmitted ? "Submitted" : task.status} /></td>
                    <td className="px-4 py-4">{task.grade !== null ? <span className="font-bold text-slate-900">{task.grade}<span className="text-[10px] text-slate-400">/{task.maxScore}</span></span> : <span className="text-slate-400 italic">— / 100</span>}</td>
                    <td className="px-4 py-4"><button type="button" onClick={() => openSubmit(task)} className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold ${task.status === "Graded" ? "bg-blue-50 text-blue-700" : "bg-blue-700 text-white"}`}>{task.status === "Graded" ? t.viewEval : task.status === "Submitted" ? t.resubmit : t.submitDeliverable}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>{rows.length} / {TASKS.length}</span></div>
      </div>

      {openTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-700"><ClipboardList size={12} />{t.modalEyebrow}</p><h2 className="mt-1 text-sm font-bold text-slate-900">{t.modalTitle} — {openTask.title}</h2></div>
              <button type="button" onClick={() => setOpenTask(null)} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-600"><span>📅 {t.dueDate}: {openTask.due}</span><span>★ Max Score: {openTask.maxScore} Pts</span><span>⚖ {t.weight}: {openTask.weight}</span></div>
            {openTask.status === "Graded" && <div className="mt-3 rounded-lg border border-teal-100 bg-teal-50 px-3 py-2 text-[11px] text-teal-800"><strong>{t.grade}: {openTask.grade} / {openTask.maxScore}</strong>{openTask.feedback && <p className="mt-1 italic">“{openTask.feedback}”</p>}</div>}
            <label className="mt-4 block text-xs font-semibold text-slate-800">{t.notes}<textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t.notesPlaceholder} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" /></label>
            <p className="mt-1 text-[10px] text-slate-500">{t.notesHelp}</p>
            <label className="mt-4 block text-xs font-semibold text-slate-800">{t.url}<input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://gitlab. apexcloud.sa/cohort-8/kareem-task05" className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" /></label>
            <p className="mt-1 text-[10px] text-slate-500">{t.urlHelp}</p>
            <p className="mt-4 text-xs font-semibold text-slate-800">{t.artifacts}</p>
            <label className="mt-2 flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-blue-200 bg-blue-50/60 px-4 py-6 text-center hover:border-blue-400"><Upload size={22} className="text-blue-700" /><span className="text-xs font-semibold text-slate-800">{t.drop}</span><span className="text-[10px] text-slate-500">{t.dropHelp}</span><input type="file" accept=".zip,.pdf" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
            {file && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-700">📎 {file.name} • {(file.size / 1024 / 1024).toFixed(1)} MB • Ready for ingestion</p>}
            <label className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-slate-700"><input type="checkbox" checked={certified} onChange={(event) => setCertified(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700" />{t.certify}</label>
            <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={() => setOpenTask(null)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">{t.cancel}</button>{submitError && <p role="alert" className="me-auto self-center text-[11px] text-rose-700">{submitError}</p>}<button type="button" onClick={confirmSubmit} disabled={!certified || submitting || openTask.status === "Graded"} className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50">➤ {t.confirmSubmit}</button></div>
          </div>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
