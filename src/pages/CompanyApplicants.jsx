import { useState } from "react";
import { Check, Download, Search } from "lucide-react";
import { useI18n } from "../useI18n";
import { applicationsApi, opportunitiesApi, asList, useApi } from "../api";
import { applicantRow, loadApplicants } from "../api/company";
import { statusKey } from "../api/format";
import DetailModal from "../Component/DetailModal";
import { ErrorBox, Loading } from "../Component/ApiState";

// Application status -> board column.
function stageOf(status) {
  const s = statusKey(status);
  if (/(reject|withdraw|declin|cancel)/.test(s)) return "Rejected";
  if (/(accept|offer|placed|admit)/.test(s)) return "Accepted";
  if (/interview/.test(s)) return "Interviewing";
  if (/(shortlist|screen|exam|review)/.test(s)) return "Shortlisted";
  return "New";
}

async function loadBoard(language) {
  const opps = asList(await opportunitiesApi.list(), "opportunities");
  return (await loadApplicants(opps)).map((app) => {
    const row = applicantRow(app, language);
    return {
      ...row,
      id: row.id,
      studentId: row.raw?.student?.universityId || row.raw?.studentId?.universityId || "",
      tags: [row.track, row.examScore !== undefined ? `Exam ${row.examScore}` : null, row.opportunity].filter(Boolean),
      stage: stageOf(row.raw.status),
    };
  });
}
import { downloadText } from "../data/validation";

const text = {
  en: { eyebrow: "Enterprise Portal / Talent Acquisition / Applicant Board", title: "Applicant Board & Pipeline", subtitle: "Track accredited candidates across recruitment stages from intake to final placement.", export: "Export Pipeline CSV", import: "Import Evaluation Rubric", search: "Search candidate name or student ID...", track: "All Academic Tracks", gpa: "All GPA Tiers", selectAll: "Select All (0/24)", advance: "Advance Stage", reject: "Reject", reset: "Reset", stages: [["New", 6], ["Shortlisted", 5], ["Interviewing", 4], ["Accepted", 3], ["Rejected", 6]], view: "View" },
  ar: { eyebrow: "بوابة المؤسسة / اكتساب المواهب / لوحة المتقدمين", title: "لوحة المتقدمين ومسار القبول", subtitle: "تابع المتقدمين المعتمدين عبر مراحل التوظيف من الاستلام حتى التعيين النهائي.", export: "تصدير مسار CSV", import: "استيراد معيار التقييم", search: "ابحث باسم المتقدم أو الرقم الجامعي...", track: "كل المسارات الأكاديمية", gpa: "كل مستويات المعدل", selectAll: "تحديد الكل (0/24)", advance: "تقدير المرحلة", reject: "رفض", reset: "إعادة", stages: [["جدد", 6], ["قائمة قصيرة", 5], ["مقابلات", 4], ["مقبولون", 3], ["مرفوضون", 6]], view: "عرض" },
};

export default function CompanyApplicants() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]);
  const { data: rows, loading, error, reload } = useApi(() => loadBoard(language), [language], { initial: [] });
  const [detail, setDetail] = useState(null);
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState("");
  const [toast, setToast] = useState("");

  const visible = rows.filter((a) => !query || `${a.name} ${a.studentId}`.toLowerCase().includes(query.toLowerCase()));
  const gpas = rows.map((a) => Number(a.gpa)).filter((g) => Number.isFinite(g));
  const stageCount = (stage) => visible.filter((a) => a.stage === stage).length;

  async function run(fn, message) {
    setActionError("");
    try {
      await fn();
      if (message) notify(message);
      await reload();
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  }
  const toggle = (id) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportCsv() {
    const lines = visible.map((a) => [a.name, a.studentId, a.uni, a.tags.join("|"), a.date, a.stage].join(","));
    downloadText("applicant-pipeline.csv", ["name,id,university,tags,date,stage", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير مسار المتقدمين" : "Pipeline exported");
  }
  function bulkStage(stage) {
    if (selected.length === 0) { notify(language === "ar" ? "اختر متقدمين أولًا" : "Select applicants first"); return; }
    // POST /api/applications/bulk-decision
    const decision = stage === "Rejected" ? "reject" : "accept";
    run(() => applicationsApi.bulkDecide(selected, decision, decision === "reject" ? { rejectionCode: "NOT_SELECTED" } : {}), `${selected.length} → ${stage}`)
      .then((ok) => ok && setSelected([]));
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title} </h1><p className="mt-2 max-w-xl text-sm text-slate-500">{t.subtitle}</p></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={exportCsv} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => notify(language === "ar" ? "تم فتح مستورد معايير التقييم" : "Rubric import opened")} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Check size={14} />{t.import}</button></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[["Active In-Pipe", String(rows.filter((a) => a.stage !== "Rejected").length), ""], ["Avg. Cohort GPA", gpas.length ? (gpas.reduce((x, y) => x + y, 0) / gpas.length).toFixed(2) : "—", "Scale 4.00"], ["Shortlisted", String(rows.filter((a) => a.stage === "Shortlisted").length), ""], ["Accepted", String(rows.filter((a) => a.stage === "Accepted").length), ""], ["Rejected", String(rows.filter((a) => a.stage === "Rejected").length), ""]].map(([label, value, sub]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[9px] font-semibold uppercase text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-[9px] text-teal-700">{sub}</p></div>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"><label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label><select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.track}</option></select>
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2"><input type="checkbox" onChange={(e) => setSelected(e.target.checked ? visible.map((a) => a.id) : [])} className="accent-blue-700" /><span className="text-[10px] text-slate-600">{language === "ar" ? `تحديد الكل (${selected.length}/${visible.length})` : `Select All (${selected.length}/${visible.length})`}</span></div>
        <button type="button" onClick={() => bulkStage("Shortlisted")} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-500 hover:bg-blue-50">→ {t.advance}</button><button type="button" onClick={() => bulkStage("Rejected")} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-500 hover:bg-rose-50">{t.reject}</button><button type="button" onClick={() => { setQuery(""); setSelected([]); }} className="text-slate-400">↻ {t.reset}</button>
      </div>
      <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
      {loading && <Loading />}
      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
        {t.stages.map(([label], stageIndex) => {
          const stageKey = ["New", "Shortlisted", "Interviewing", "Accepted", "Rejected"][stageIndex];
          const count = stageCount(stageKey);
          const items = visible.filter((a) => a.stage === stageKey);
          return <div key={label} className="rounded-xl bg-slate-100/70 p-2"><div className="flex justify-between px-1 py-2"><p className="flex items-center gap-1.5 text-[10px] font-bold text-slate-800">● {label} <span className="rounded-full bg-white px-1.5 text-[9px] text-slate-600">{count}</span></p></div>
            <div className="space-y-2">{items.map((a) => <div key={a.id} className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm"><div className="flex items-center gap-2"><input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} className="accent-blue-700" /><span className="text-[11px] font-semibold text-slate-900">{a.name}</span></div><p className="ms-6 text-[9px] text-slate-500">{a.uni}</p><div className="ms-6 mt-2 flex flex-wrap gap-1">{a.tags.map((tag) => <span key={tag} className="rounded bg-blue-50 px-1.5 py-0.5 text-[8px] text-blue-700">{tag}</span>)}</div><div className="mt-2 flex justify-between border-t border-slate-100 pt-1.5 text-[8px] text-slate-400"><span>📅 {a.date}</span><button type="button" onClick={() => { setDetail(a); setNote(""); }} className="font-semibold text-blue-700 hover:underline">{t.view}</button></div></div>)}</div>
          </div>;
        })}
      </div>
      <DetailModal
        open={Boolean(detail)}
        title={detail?.name || ""}
        onClose={() => setDetail(null)}
        footer={detail && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => run(() => applicationsApi.decide(detail.id, "reject", { rejectionCode: "NOT_SELECTED", note }), language === "ar" ? "تم الرفض" : "Rejected").then((ok) => ok && setDetail(null))} className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">{t.reject}</button>
            <button type="button" onClick={() => run(() => applicationsApi.decide(detail.id, "accept", { note }), language === "ar" ? "تم القبول" : "Accepted").then((ok) => ok && setDetail(null))} className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white">{language === "ar" ? "قبول" : "Accept"}</button>
          </div>
        )}
      >
        {detail && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-600">{detail.uni}</p>
            <p><strong className="text-slate-800">{detail.opportunity}</strong> • {detail.track} • {detail.status}</p>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">{language === "ar" ? "التقييم" : "Rating"}:</span>
              {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => run(() => applicationsApi.rate(detail.id, n), "★".repeat(n)).then(() => setDetail({ ...detail, rating: n }))} className={`text-lg ${n <= (detail.rating || 0) ? "text-amber-500" : "text-slate-300"}`}>★</button>)}
            </div>
            <label className="block font-semibold text-slate-700">{language === "ar" ? "ملاحظة داخلية" : "Internal note"}
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-normal" />
            </label>
            <button type="button" disabled={!note.trim()} onClick={() => run(() => applicationsApi.addNote(detail.id, note.trim()), language === "ar" ? "تمت إضافة الملاحظة" : "Note added").then((ok) => ok && setNote(""))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-blue-700 disabled:opacity-50">{language === "ar" ? "حفظ الملاحظة" : "Save note"}</button>
          </div>
        )}
      </DetailModal>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
