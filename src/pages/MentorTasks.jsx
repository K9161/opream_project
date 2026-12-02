import { useState } from "react";
import { AlertTriangle, Check, FileText, ShieldCheck, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { chatApi, placementsApi, tasksApi, asList, useApi } from "../api";
import { internOf, loadMentorPlacements } from "../api/mentor";
import { fmtDate, fmtTime, idOf, num, statusText } from "../api/format";
import { ErrorBox, Loading } from "../Component/ApiState";

// All submissions on tasks of my interns, newest first; ungraded ones first.
async function loadGradingQueue(language) {
  const placements = await loadMentorPlacements();
  const perPlacement = await Promise.all(placements.map(async (p) => {
    const tasks = asList(await placementsApi.tasks(idOf(p)).catch(() => []), "tasks");
    const subs = await Promise.all(tasks.map(async (task) => {
      const list = asList(await tasksApi.submissions(idOf(task)).catch(() => []), "submissions");
      return list.map((sub) => ({
        id: idOf(sub),
        task,
        taskTitle: task.title || "Task",
        maxScore: num(task.maxScore, 100),
        weight: task.weight,
        dueDate: task.dueDate,
        kind: sub.kind || "text",
        value: sub.value || sub.link || sub.text || "",
        submittedAt: sub.submittedAt || sub.createdAt,
        late: task.dueDate && new Date(sub.submittedAt || sub.createdAt) > new Date(task.dueDate),
        score: sub.score,
        feedback: sub.feedback || "",
        status: sub.status,
        intern: internOf(p),
        version: sub.version || sub.attempt,
      }));
    }));
    return { placement: p, intern: internOf(p), tasks, subs: subs.flat() };
  }));
  const queue = perPlacement.flatMap((x) => x.subs).sort((a, b) => {
    const ga = a.score !== undefined && a.score !== null;
    const gb = b.score !== undefined && b.score !== null;
    if (ga !== gb) return ga ? 1 : -1;
    return new Date(b.submittedAt) - new Date(a.submittedAt);
  });
  return { queue, interns: perPlacement.map((x) => x.intern), language };
}

const text = {
  en: { eyebrow: "Mentor portal / Tasks & assignments / Task #04 grading", title: "Grade Submission: CI/CD Pipeline & Containerized Deployment", version: "Version Audit (v1.2)", create: "Create New Task", accredited: "Accredited Module: Cloud Native DevSecOps", student: "Kareem Al-Sayed (STD-441029) — Track: Full Stack Engineering • Cohort VIII", submitted: "Submitted", onTime: "On Time", max: "Max Score", weight: "Task Weight", candidate: "Candidate 14 of 32", notes: "Candidate Notes & Deployment Architecture", verified: "Self-Assessment Verified", quote: "Completed Dockerfile optimization, multi-stage builds, and GitLab CI YAML pipeline with automated unit testing and Helm chart deployment to local Minikube.", artifacts: "ATTACHED ARTIFACTS (3)", code: "CODE PREVIEW", preview: "Open Preview", tests: "18 Passed Unit Tests", sast: "SAST Scan Failed (Trivy CVE Severity: HIGH)", audit: "Institutional Audit Chain", auditText: "Grade revisions trigger automated alerts to Faculty Dean of Higher Education (KFUPM Academic Liaison). Deficiency remediations must be logged with 72-hour mentor review SLA.", hash: "HASH: 4b9a08... f9c2", grading: "Grading Assessment", deficiency: "Deficiency Tier", numerical: "Numerical Score", scale: "Academic grading scale (0–100)", warn: "Feedback is mandatory for scores below 50% (Academic Council Deficiency Protocol)", warnText: "Because this score is below the 50% passing threshold, institutional regulations require detailed feedback explaining specific deficiencies and remediation instructions.", rubric: "Criterion Breakdown Rubric", maxPts: "Max 25 pts each", criteria: [["Docker Multi-Stage Optimization", "Failed image pruning & layer caching", 10], ["Pipeline Security & Secret Handling", "Critical raw secrets in CI variables", 8], ["Helm Deployment & Ingress", "Minikube service template validated", 12], ["Code Cleanliness & Documentation", "Inline notes provided in YAML file", 12]], feedback: "Mentor Feedback & Remediation Notes", feedbackReq: "Mandatory field", feedbackHelp: "Please provide constructive feedback explaining the criteria missed and steps required for resubmission...", timeline: "Required remediation timeline: Candidate has 7 calendar days to revise and submit branch fix.", save: "Save Grade", return: "Return for Resubmission", advisor: "Faculty Academic Advisor: Dr. M. Al-Ghamdi", escalate: "Escalate" },
  ar: { eyebrow: "بوابة المشرف / المهام والتكليفات / تقييم المهمة 04", title: "تقييم التسليم: خط أنابيب CI/NCD ونشر الحاويات", version: "سجل الإصدارات (v1.2)", create: "إنشاء مهمة جديدة", accredited: "وحدة معتمدة: DevSecOps السحابية الأصلية", student: "كريم السيد (STD-441029) — المسار: هندسة الواجهات • الدفعة الثامنة", submitted: "قُدّمت", onTime: "في الموعد", max: "الدرجة القصوى", weight: "وزن المهمة", candidate: "المرشح 14 من 32", notes: "ملاحظات المتقدم ومعمارية النشر", verified: "التقييم الذاتي موثّق", quote: "أكملت تحسين Dockerfile والبناء متعدد المراحل وخط أنابيب GitLab CI YAML مع اختبارات وحدة آلية ونشر مخطط Helm على Minikube المحلي.", artifacts: "المرفقات (3)", code: "معاينة الكود", preview: "فتح المعاينة", tests: "18 اختبار وحدة ناجح", sast: "فحص SAST فشل (Trivy CVE خطورة عالية)", audit: "سجل التدقيق المؤسسي", auditText: "تعديلات الدرجات تُطلق تنبيهات تلقائية لعميد التعليم العالي (مسؤول KFUPM الأكاديمي). يجب تسجيل معالجة القصور خلال مهلة 72 ساعة لمراجعة المشرف.", hash: "التجزئة: 4b9a08... f9c2", grading: "تقييم الدرجة", deficiency: "فئة القصور", numerical: "الدرجة الرقمية", scale: "مقياس التقييم الأكاديمي (0–100)", warn: "الملاحظات إلزامية للدرجات أقل من 50% (بروتوكول القصور)", warnText: "بما أن هذه الدرجة أقل من حد النجاح 50%، تتطلب اللوائح المؤسسية ملاحظات مفصلة تشرح أوجه القصور وتعليمات المعالجة.", rubric: "معايير التفصيل", maxPts: "الحد الأقصى 25 نقطة لكل معيار", criteria: [["تحسين البناء متعدد المراحل", "فشل تقليم الصور وتخزين الطبقات", 10], ["أمان الخط أنابيب والأسرار", "أسرار خام في متغيرات CI", 8], ["نشر Helm وIngress", "قالب خدمة Minikube تم التحقق منه", 12], ["نظافة الكود والتوثيق", "ملاحظات داخلية في ملف YAML", 12]], feedback: "ملاحظات المشرف والمعالجة", feedbackReq: "حقل إلزامي", feedbackHelp: "يرجى تقديم ملاحظات بنّاءة تشرح المعايير المفقودة والخطوات المطلوبة لإعادة التسليم...", timeline: "مهلة المعالجة المطلوبة: أمام المتقدم 7 أيام لتعديل الفرع وإعادة التسليم.", save: "حفظ الدرجة", return: "إعادة للتسليم", advisor: "المستشار الأكاديمي: د. م. الغامدي", escalate: "تصعيد" },
};


export default function MentorTasks() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const { data, loading, error, reload } = useApi(() => loadGradingQueue(language), [language], { initial: { queue: [], interns: [] } });
  const [index, setIndex] = useState(0);
  const current = data.queue[Math.min(index, Math.max(0, data.queue.length - 1))] || null;
  const [scoreEdit, setScore] = useState(null);
  const [feedbackEdit, setFeedback] = useState(null);
  const score = scoreEdit ?? (current?.score != null ? Math.round((current.score / current.maxScore) * 100) : 0);
  const feedback = feedbackEdit ?? (current?.feedback || "");
  const [actionError, setActionError] = useState("");
  const [versionOpen, setVersionOpen] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", due: "", max: 100, weight: 10, placementId: "", description: "" });
  const [preview, setPreview] = useState(null);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState(false);
  const [returned, setReturned] = useState(false);
  const [escalated, setEscalated] = useState(false);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function go(step) {
    setIndex((i) => Math.min(Math.max(0, i + step), Math.max(0, data.queue.length - 1)));
    setScore(null);
    setFeedback(null);
    setSaved(false);
    setReturned(false);
  }

  // POST /api/submissions/:id/grade — the UI works in percent, the API in task points.
  async function saveGrade() {
    if (!current || (score < 50 && !feedback.trim())) return;
    setActionError("");
    try {
      const points = Math.round((score / 100) * current.maxScore * 10) / 10;
      await tasksApi.grade(current.id, points, feedback.trim(), current.score != null ? "Re-graded by mentor" : undefined);
      setSaved(true);
      notify(language === "ar" ? "تم حفظ الدرجة وإشعار الطالب" : "Grade saved and student notified");
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // There is no "return" endpoint, so the student is messaged to resubmit.
  async function returnForRevision() {
    if (!current) return;
    try {
      await chatApi.createThread({ participantIds: [current.intern.studentId], subject: `${current.taskTitle}: ${language === "ar" ? "مطلوب إعادة التسليم" : "please resubmit"}`, isTicket: false });
      setReturned(true);
      notify(language === "ar" ? "أُعيد التسليم للمرشح" : "Submission returned for revision");
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function escalate() {
    if (!current) return;
    try {
      await chatApi.createThread({ participantIds: [], subject: `Escalation: ${current.intern.name} — ${current.taskTitle}`, isTicket: true });
      setEscalated(true);
      notify(language === "ar" ? "تم تصعيد الملف للمستشار الأكاديمي" : "Escalated to Faculty Academic Advisor");
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function createTask() {
    const placementId = newTask.placementId || data.interns[0]?.placementId;
    if (!newTask.title.trim() || !placementId) return;
    setActionError("");
    try {
      await placementsApi.createTask(placementId, {
        title: newTask.title.trim(),
        description: newTask.description,
        maxScore: Number(newTask.max) || 100,
        weight: Number(newTask.weight) || 10,
        dueDate: newTask.due ? new Date(`${newTask.due}T23:59:00`).toISOString() : undefined,
        allowLateSubmission: true,
      });
      setTaskModal(false);
      setNewTask({ title: "", due: "", max: 100, weight: 10, placementId: "", description: "" });
      notify(language === "ar" ? "تم إنشاء المهمة" : "Task created");
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{current ? `${language === "ar" ? "تقييم التسليم" : "Grade Submission"}: ${current.taskTitle}` : t.title}</h1><p className="mt-2 text-sm text-slate-500">{current ? `${current.intern.name} • ${current.intern.universityId} • ${current.intern.track}` : (language === "ar" ? "لا توجد تسليمات بانتظار التقييم." : "No submissions to grade.")}</p></div><div className="flex gap-2"><button type="button" onClick={() => setVersionOpen(!versionOpen)} className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">↺ {t.version}</button><button type="button" onClick={() => setTaskModal(true)} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">＋ {t.create}</button></div></div>

      {versionOpen && current && <div className="rounded-xl border border-slate-200 bg-white p-4 text-[10px] shadow-sm"><p className="font-bold text-slate-800">{t.version}</p>{data.queue.filter((q) => q.task === current.task && q.intern.placementId === current.intern.placementId).map((q) => <p key={q.id} className="mt-1 text-slate-500">{fmtDate(q.submittedAt, language, true)} · {q.score != null ? `${q.score}/${q.maxScore}` : "—"} · {q.kind}</p>)}</div>}
      <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
      {loading && <Loading />}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-2.5 text-[10px]"><span className="font-semibold text-teal-800">● {t.accredited}</span><span className="text-slate-600">✓ {t.submitted} {current ? `${fmtDate(current.submittedAt, language)} • ${fmtTime(current.submittedAt, language)}` : "—"} {current?.late ? "(LATE)" : `(${t.onTime})`}</span><span>{t.max}: {current?.maxScore ?? 100} Pts • {t.weight}: {current?.weight ?? "—"}%</span><span className="text-blue-700"><button type="button" disabled={index === 0} onClick={() => go(-1)} className="px-1 disabled:opacity-30">‹</button> {data.queue.length ? index + 1 : 0} / {data.queue.length} <button type="button" disabled={index >= data.queue.length - 1} onClick={() => go(1)} className="px-1 disabled:opacity-30">›</button></span></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.notes}</h2><span className="rounded-full bg-teal-100 px-2 py-1 text-[9px] font-semibold text-teal-700">✓ {t.verified}</span></div>{current ? (
              <>
                <p className="mt-3 text-[10px] font-bold text-slate-700">{t.artifacts} • {statusText(current.kind)}</p>
                {/^https?:\/\//.test(current.value) ? (
                  <a href={current.value} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 rounded bg-blue-700 px-3 py-1.5 text-[10px] font-semibold text-white no-underline"><FileText size={11} />{current.value}</a>
                ) : /^data:/.test(current.value) ? (
                  <a href={current.value} download={`${current.taskTitle}-${current.intern.name}`} className="mt-2 inline-flex items-center gap-1 rounded bg-blue-700 px-3 py-1.5 text-[10px] font-semibold text-white no-underline"><FileText size={11} />{language === "ar" ? "تحميل الملف" : "Download file"}</a>
                ) : (
                  <button type="button" onClick={() => setPreview({ name: current.taskTitle, text: current.value })} className="mt-2 block w-full text-start"><pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-900 p-3 font-mono text-[10px] leading-5 text-slate-200">{current.value || "—"}</pre></button>
                )}
                {current.task.description && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-[11px] leading-6 text-slate-700">{current.task.description}</p>}
              </>
            ) : <p className="mt-3 text-[11px] text-slate-500">—</p>}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="flex items-center gap-2 text-xs font-bold text-slate-900"><ShieldCheck size={14} className="text-blue-700" />{t.audit}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{t.auditText}</p><p className="mt-2 text-[9px] font-mono text-slate-500">{t.hash}</p></div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">≡ {t.grading}</h2><span className="rounded bg-rose-50 px-2 py-1 text-[9px] font-semibold text-rose-700">{t.deficiency}</span></div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 p-3"><div><p className="text-[10px] font-semibold text-slate-600">{t.numerical}</p><p className="text-[9px] text-slate-400">{t.scale}</p></div><div className="flex items-baseline gap-1"><input type="number" min={0} max={100} value={score} onChange={(e) => setScore(Number(e.target.value))} className="w-16 rounded border border-slate-200 px-2 py-1 text-2xl font-bold text-rose-700" /><span className="text-xs text-slate-500">/ 100</span></div></div>
            {score < 50 && <div className="mt-3 flex gap-2 rounded-lg bg-rose-50 p-3"><AlertTriangle size={18} className="shrink-0 text-rose-700" /><div><p className="text-[10px] font-bold text-rose-800">⚠ {t.warn}</p><p className="mt-1 text-[10px] leading-5 text-rose-700">{t.warnText}</p></div></div>}
            <div className="mt-4 flex justify-between"><p className="text-[10px] font-bold text-slate-700">{t.rubric}</p><span className="text-[9px] text-slate-500">{t.maxPts}</span></div>
            <div className="mt-2 space-y-2">{t.criteria.map(([label, note, max]) => { const got = Math.round((score / 100) * 25); return <div key={label} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 text-[10px]"><span><span className="block font-semibold text-slate-800">{label}</span><span className="text-[9px] text-rose-600">{note}</span></span><span className="font-bold text-blue-700">{got} / {max}</span></div>; })}</div>
            <label className="mt-4 block text-[10px] font-bold text-slate-700">{t.feedback} <span className="text-rose-600">* {t.feedbackReq}</span><textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder={t.feedbackHelp} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-normal outline-none focus:border-blue-500" /></label>
            <p className="mt-1 text-[9px] text-slate-500">{t.timeline}</p>
            <button type="button" onClick={saveGrade} disabled={!current || (score < 50 && !feedback.trim())} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><Check size={12} />{saved ? (language === "ar" ? "تم الحفظ ✓" : "Saved ✓") : t.save}</button>
            <button type="button" onClick={returnForRevision} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-[10px] font-semibold text-amber-700 hover:bg-amber-50">↺ {returned ? (language === "ar" ? "أُعيد للتسليم ✓" : "Returned ✓") : t.return}</button>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-[10px]"><p className="font-semibold text-blue-800">{t.advisor}</p><button type="button" onClick={escalate} className="mt-2 rounded-lg border border-blue-200 px-3 py-1.5 font-semibold text-blue-700 hover:bg-blue-50">{escalated ? "✓ " : ""}{t.escalate} ↗</button></div>
        </div>
      </div>

      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-slate-900">{preview.name}</h2><button type="button" onClick={() => setPreview(null)} className="text-slate-400"><X size={18} /></button></div>
            <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-[10px] leading-5 text-slate-200">{preview.text}</pre>
            <div className="mt-4 flex justify-end"><button type="button" onClick={() => setPreview(null)} className="rounded-lg border border-slate-200 px-5 py-2 text-xs font-semibold text-slate-600">{language === "ar" ? "إغلاق" : "Close"}</button></div>
          </div>
        </div>
      )}

      {taskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-slate-900">{t.create}</h2><button type="button" onClick={() => setTaskModal(false)} className="text-slate-400"><X size={18} /></button></div>
            <label className="mt-4 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "المتدرب" : "Intern"}<select value={newTask.placementId || data.interns[0]?.placementId || ""} onChange={(e) => setNewTask({ ...newTask, placementId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">{data.interns.map((i) => <option key={i.placementId} value={i.placementId}>{i.name} — {i.track}</option>)}</select></label>
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "عنوان المهمة" : "Task title"}<input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.dueDate || (language === "ar" ? "تاريخ الاستحقاق" : "Due date")}<input type="date" value={newTask.due} onChange={(e) => setNewTask({ ...newTask, due: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "الوصف" : "Description"}<textarea rows={2} value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.weight} (%)<input type="number" min={1} max={100} value={newTask.weight} onChange={(e) => setNewTask({ ...newTask, weight: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.max}<input type="number" min={1} max={1000} value={newTask.max} onChange={(e) => setNewTask({ ...newTask, max: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
            <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={() => setTaskModal(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{language === "ar" ? "إلغاء" : "Cancel"}</button><button type="button" onClick={createTask} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{t.create}</button></div>
          </div>
        </div>
      )}
    </section>
  );
}
