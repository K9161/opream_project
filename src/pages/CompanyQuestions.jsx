import { useState } from "react";
import { BookOpen, Plus, Search, Trash2, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { examsApi, opportunitiesApi, questionBankApi, asItem, asList, useApi } from "../api";
import { fmtDate, idOf, num, personName } from "../api/format";
import { ErrorBox, Loading } from "../Component/ApiState";

const LETTERS = "ABCDEFGH";

function toQuestion(q, language) {
  const type = q.type || "MCQ";
  const options = Array.isArray(q.options) && q.options.length
    ? q.options.map((opt, i) => {
        const text = typeof opt === "string" ? opt : opt.text;
        return [LETTERS[i], text, text === q.correctAnswer || opt.correct === true];
      })
    : null;
  return {
    id: idOf(q),
    subject: q.subject || "General",
    type: /true|false|tf/i.test(type) ? "True / False" : /mcq|choice/i.test(type) ? `MCQ${options ? "" : ""}` : "Short Answer",
    level: q.difficulty || q.level || "Medium",
    points: num(q.points, 1),
    used: q.usedCount ? `Used in ${q.usedCount} exams` : "",
    title: q.questionText || q.text || "",
    rubric: q.rubric || "",
    options: options && !/true|false/i.test(type) ? options : null,
    answer: !options || /true|false/i.test(type) ? q.correctAnswer : "",
    tags: Array.isArray(q.tags) ? q.tags.join(" ") : q.tags || "",
    author: [personName(q.createdBy, ""), fmtDate(q.createdAt, language)].filter(Boolean).join(" • "),
  };
}

async function loadBank(language) {
  const [questions, opps] = await Promise.all([questionBankApi.list(), opportunitiesApi.list().catch(() => [])]);
  const list = asList(questions, "questions").map((q) => toQuestion(q, language));
  const folders = new Map();
  list.forEach((q) => folders.set(q.subject, (folders.get(q.subject) || 0) + 1));
  return {
    questions: list,
    folders: [...folders.entries()].map(([name, count]) => ({ name, count, tags: [] })),
    opportunities: asList(opps, "opportunities"),
  };
}

const EMPTY_Q = { subject: "", type: "MCQ", text: "", options: "", correct: "", points: 1 };

const text = {
  en: { eyebrow: "Recruitment & Admission / Question Bank", title: "Question Bank & Assessments", subtitle: "Curate technical screening questions, manage topic folders, and assemble standard evaluation exams for prospective interns.", newFolder: "New Folder", newQuestion: "Create New Question", createExam: "Create Exam", categories: "Categories & Folders", searchCats: "Search categories...", searchFolder: "Search in folder...", type: "Question type", allTypes: "All Types", levels: "All Levels", health: "Repository Health", total: "Bank Total", questions: "Questions", live: "Active Exams", templates: "Templates Live", scoring: "Auto-scoring enabled", batch: "Batch Import .CSV", rigor: "Academic Rigor Verification", rigorText: "All screening assessment tests undergo automated rubrics aligning with university internship semester standards.", short: "Short Answer", mcq: "MCQ (Single Choice)", tf: "True / False", rubric: "GRADING RUBRIC KEY POINTS", tags: "Tags", created: "Created by", showing: "Showing 1–4 of 24 questions in Frontend Development" },
  ar: { eyebrow: "التوظيف والقبول / بنك الأسئلة", title: "بنك الأسئلة والتقييمات", subtitle: "تنظيم أسئلة الفحص التقني وإدارة مجلدات المواضيع وتجميع اختبارات التقييم القياسية للمتقدمين.", newFolder: "مجلد جديد", newQuestion: "إنشاء سؤال", createExam: "إنشاء امتحان", categories: "التصنيفات والمجلدات", searchCats: "ابحث في التصنيفات...", searchFolder: "ابحث في المجلد...", type: "نوع السؤال", allTypes: "كل الأنواع", levels: "كل المستويات", health: "صحة المستودع", total: "إجمالي البنك", questions: "سؤال", live: "امتحانات نشطة", templates: "قوالب جاهزة", scoring: "التقييم الآلي مفعّل", batch: "استيراد دفعة CSV", rigor: "التحقق من الصرامة الأكاديمية", rigorText: "تخضع كل اختبارات الفحص لمعايير تقييم آلية متوافقة مع معايير الفصل التدريبي الجامعي.", short: "إجابة قصيرة", mcq: "اختيار متعدد (إجابة واحدة)", tf: "صح / خطأ", rubric: "معايير التقييم الرئيسية", tags: "الوسوم", created: "أُنشئ بواسطة", showing: "عرض 1–4 من 24 سؤالًا في تطوير الواجهات" },
};

export default function CompanyQuestions() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const { data, loading, error, reload } = useApi(() => loadBank(language), [language], { initial: { questions: [], folders: [], opportunities: [] } });
  const BANK_FOLDERS = data.folders;
  const [folderName, setFolderName] = useState(null);
  const folder = BANK_FOLDERS.find((f) => f.name === folderName) || BANK_FOLDERS[0] || { name: "—", count: 0, tags: [] };
  const setFolder = (f) => setFolderName(f.name);
  const BANK_QUESTIONS = data.questions.filter((q) => q.subject === folder.name);
  const [picked, setPicked] = useState([]);
  const [examModal, setExamModal] = useState(false);
  const [exam, setExam] = useState({ opportunityId: "", title: "", durationMinutes: 45, publish: true });
  const [qForm, setQForm] = useState(EMPTY_Q);
  const [actionError, setActionError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All Types");
  const [difficulty, setDifficulty] = useState("All Levels");
  const [toast, setToast] = useState("");
  const [questionModal, setQuestionModal] = useState(false);
  const [draft, setDraft] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  async function addQuestion() {
    const text = (draft || qForm.text).trim();
    if (!text) return;
    const options = qForm.type === "MCQ" ? qForm.options.split("\n").map((x) => x.trim()).filter(Boolean) : qForm.type === "TrueFalse" ? ["True", "False"] : undefined;
    setActionError("");
    try {
      await questionBankApi.create({
        subject: qForm.subject.trim() || (folder.name !== "—" ? folder.name : "General"),
        questionText: text,
        type: qForm.type,
        ...(options ? { options } : {}),
        ...(qForm.correct ? { correctAnswer: qForm.correct } : {}),
        points: Number(qForm.points) || 1,
      });
      setQuestionModal(false);
      setDraft("");
      setQForm(EMPTY_Q);
      notify(language === "ar" ? "تمت إضافة السؤال" : "Question added");
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function createExam() {
    const opportunityId = exam.opportunityId || idOf(data.opportunities[0]);
    if (!opportunityId || !exam.title.trim() || !picked.length) {
      setActionError(language === "ar" ? "اختر الفرصة والعنوان وأسئلة من البنك." : "Pick an opportunity, a title and questions from the bank.");
      return;
    }
    setActionError("");
    try {
      const created = asItem(await examsApi.create({
        opportunityId,
        title: exam.title.trim(),
        durationMinutes: Number(exam.durationMinutes) || 45,
        bankQuestionIds: picked,
        questions: [],
      }), "exam");
      if (exam.publish && idOf(created)) await examsApi.publish(idOf(created));
      setExamModal(false);
      setPicked([]);
      notify(language === "ar" ? "تم إنشاء الامتحان" : "Exam created");
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-xl text-sm text-slate-500">{t.subtitle}</p></div><div className="flex gap-2"><button type="button" onClick={() => setQuestionModal(true)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Plus size={14} />{t.newQuestion}</button><button type="button" onClick={() => { setActionError(""); setExamModal(true); }} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><BookOpen size={14} />{t.createExam}</button></div></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.categories}</h2><button type="button" onClick={() => { setQForm({ ...EMPTY_Q, subject: window.prompt(language === "ar" ? "اسم المجلد (الموضوع):" : "Folder (subject) name:") || "" }); setQuestionModal(true); }} className="text-[10px] font-semibold text-blue-700 hover:underline">＋ {t.newFolder}</button></div><label className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={13} /><input placeholder={t.searchCats} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
            <div className="mt-3 space-y-1">{BANK_FOLDERS.map((f) => <button key={f.name} type="button" onClick={() => setFolder(f)} className={`w-full rounded-lg p-2 text-start ${folder.name === f.name ? "bg-blue-50" : "hover:bg-slate-50"}`}><div className="flex justify-between"><span className="flex items-center gap-2 text-xs font-semibold text-slate-800"><BookOpen size={13} className="text-blue-700" />{f.name}</span><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700">{f.count}</span></div><p className="ms-6 mt-1 text-[9px] text-slate-500">{f.tags.join(" • ")}</p></button>)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold text-slate-900">{t.health}</h2><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.total}</p><p className="text-xl font-bold text-blue-700">{data.questions.length}</p><p className="text-[9px] text-slate-500">{t.questions}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.live}</p><p className="text-xl font-bold text-slate-900">{BANK_FOLDERS.length}</p><p className="text-[9px] text-slate-500">{t.templates}</p></div></div><p className="mt-2 text-[9px] text-teal-700">● {t.scoring}</p><button type="button" onClick={() => notify(language === "ar" ? "تم فتح مستورد CSV" : "CSV import opened")} className="mt-2 text-[10px] font-semibold text-blue-700 hover:underline">↥ {t.batch}</button></div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4"><p className="text-[10px] font-bold text-blue-800">🛡 {t.rigor}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{t.rigorText}</p></div>
        </div>
        <div className="space-y-3 lg:col-span-2">
          <ErrorBox message={error || (!questionModal && !examModal && actionError)} onRetry={error ? reload : undefined} />
          {loading && <Loading />}
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-900">{folder.name} <span className="ms-1 rounded bg-blue-100 px-2 py-0.5 text-[9px] text-blue-700">{folder.count} Questions</span></h2><label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={13} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchFolder} className="w-40 bg-transparent text-xs text-slate-700 outline-none" /></label></div>
          <div className="flex flex-wrap gap-1.5"><span className="text-[10px] font-semibold text-slate-600">{t.type}:</span>{[t.allTypes, "Short Answer", "MCQ", "True / False"].map((x) => <button key={x} type="button" onClick={() => setType(x)} className={`rounded-full px-3 py-1 text-[9px] font-semibold ${type === x ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600"}`}>{x}</button>)}<span className="mx-2 text-slate-300">|</span><span className="text-[10px] font-semibold text-slate-600">Difficulty:</span>{["All Levels", "Easy", "Medium", "Hard"].map((x) => <button key={x} type="button" onClick={() => setDifficulty(x)} className={`rounded-full px-3 py-1 text-[9px] font-semibold ${difficulty === x ? "bg-blue-700 text-white" : "bg-blue-50 text-blue-700"}`}>{x}</button>)}</div>
          {BANK_QUESTIONS.filter((q) => !search || q.title.toLowerCase().includes(search.toLowerCase())).filter((q) => type === t.allTypes || (type === "MCQ" && q.type.startsWith("MCQ")) || (type === "Short Answer" && q.type === "Short Answer") || (type === "True / False" && q.type === "True / False")).map((q) => (
            <article key={q.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5"><input type="checkbox" checked={picked.includes(q.id)} onChange={() => setPicked((p) => (p.includes(q.id) ? p.filter((x) => x !== q.id) : [...p, q.id]))} className="accent-blue-700" title={language === "ar" ? "إضافة للامتحان" : "Add to exam"} /><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-blue-700">{q.type}</span><span className={`rounded px-2 py-0.5 text-[9px] font-semibold ${q.level === "Hard" ? "bg-rose-50 text-rose-700" : q.level === "Medium" ? "bg-blue-50 text-blue-700" : "bg-teal-50 text-teal-700"}`}>{q.level} ({q.points} Pts)</span><span className="text-[9px] text-slate-500">▤ {q.used}</span><span className="ms-auto flex gap-2 text-slate-400"><span>✎</span><Trash2 size={12} /></span></div>
              <p className="mt-2 text-xs font-semibold leading-5 text-slate-900">{q.title}</p>
              {q.rubric && <div className="mt-2 rounded-lg bg-blue-50/60 p-3"><p className="text-[9px] font-bold text-blue-700">{t.rubric}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{q.rubric}</p><span className="text-[9px] font-semibold text-teal-700">Auto-Evaluated Criterion</span></div>}
              {q.options && <div className="mt-2 grid gap-1 sm:grid-cols-3">{q.options.map(([letter, text, correct]) => <div key={letter} className={`rounded border px-2 py-1.5 text-[10px] ${correct ? "border-teal-300 bg-teal-50 text-teal-800" : "border-slate-200"}`}>{letter} {text} {correct && "✓"}</div>)}</div>}
              {q.answer && <p className="mt-2 rounded bg-teal-50 px-3 py-1.5 text-[10px] font-semibold text-teal-700">✓ {q.answer}</p>}
              <div className="mt-2 flex flex-wrap justify-between text-[9px] text-slate-400"><span>{t.tags}: {q.tags}</span><span>{t.created} {q.author}</span></div>
            </article>
          ))}
          <div className="flex justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-[10px] text-slate-500"><span>{BANK_QUESTIONS.length} {t.questions}</span><span>{picked.length} {language === "ar" ? "محدد للامتحان" : "selected for exam"}</span></div>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
      {questionModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.newQuestion}</h2><button type="button" onClick={() => setQuestionModal(false)} className="text-slate-400"><X size={18} /></button></div><label className="mt-4 block text-[10px] font-semibold text-slate-700">Question text<textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label><div className="mt-3 grid grid-cols-3 gap-2"><label className="text-[10px] font-semibold text-slate-700">Subject<input value={qForm.subject} onChange={(e) => setQForm({ ...qForm, subject: e.target.value })} placeholder={folder.name} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs" /></label><label className="text-[10px] font-semibold text-slate-700">Type<select value={qForm.type} onChange={(e) => setQForm({ ...qForm, type: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"><option value="MCQ">MCQ</option><option value="TrueFalse">True / False</option><option value="ShortAnswer">Short Answer</option></select></label><label className="text-[10px] font-semibold text-slate-700">Points<input type="number" min={1} value={qForm.points} onChange={(e) => setQForm({ ...qForm, points: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs" /></label></div>{qForm.type === "MCQ" && <label className="mt-3 block text-[10px] font-semibold text-slate-700">Options (one per line)<textarea rows={4} value={qForm.options} onChange={(e) => setQForm({ ...qForm, options: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label>}<label className="mt-3 block text-[10px] font-semibold text-slate-700">Correct answer<input value={qForm.correct} onChange={(e) => setQForm({ ...qForm, correct: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label>{actionError && <p role="alert" className="mt-2 text-[11px] text-rose-700">{actionError}</p>}<div className="mt-4 flex justify-end gap-3"><button type="button" onClick={() => setQuestionModal(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{language === "ar" ? "إلغاء" : "Cancel"}</button><button type="button" onClick={addQuestion} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{language === "ar" ? "حفظ" : "Save"}</button></div></div></div>}
      {examModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl">
        <div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.createExam}</h2><button type="button" onClick={() => setExamModal(false)} className="text-slate-400"><X size={18} /></button></div>
        <label className="mt-4 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "الفرصة" : "Opportunity"}<select value={exam.opportunityId || idOf(data.opportunities[0])} onChange={(e) => setExam({ ...exam, opportunityId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">{data.opportunities.map((o) => <option key={idOf(o)} value={idOf(o)}>{o.title}</option>)}</select></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "عنوان الامتحان" : "Exam title"}<input value={exam.title} onChange={(e) => setExam({ ...exam, title: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "المدة (دقائق)" : "Duration (minutes)"}<input type="number" min={5} value={exam.durationMinutes} onChange={(e) => setExam({ ...exam, durationMinutes: e.target.value })} className="mt-1 w-32 rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label>
        <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-700"><input type="checkbox" checked={exam.publish} onChange={(e) => setExam({ ...exam, publish: e.target.checked })} className="accent-blue-700" />{language === "ar" ? "نشر الامتحان مباشرة" : "Publish immediately"}</label>
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">{picked.length} {language === "ar" ? "سؤال محدد من البنك" : "bank questions selected"}</p>
        {actionError && <p role="alert" className="mt-2 text-[11px] text-rose-700">{actionError}</p>}
        <div className="mt-4 flex justify-end gap-3"><button type="button" onClick={() => setExamModal(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{language === "ar" ? "إلغاء" : "Cancel"}</button><button type="button" onClick={createExam} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{t.createExam}</button></div>
      </div></div>}
    </section>
  );
}
