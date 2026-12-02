import { useState } from "react";
import { Check, Clock3, Download, FileText, Search, SlidersHorizontal, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { opportunitiesApi, asList, useApi } from "../api";
import { companyOf, fmtDate, idOf, num, personName, refName, statusKey } from "../api/format";
import { ErrorBox, Loading } from "../Component/ApiState";

function normStatus(status) {
  const s = statusKey(status);
  if (/(approved|published|active|open)/.test(s)) return "Approved";
  if (/return/.test(s)) return "Returned";
  if (/reject/.test(s)) return "Rejected";
  return "Pending Approval";
}

function toItem(opp, language) {
  const company = companyOf(opp);
  const tracks = (opp.tracks || []).map((tr) => `${tr.title || tr.name} · ${num(tr.seats)} Seats`);
  const season = opp.season || opp.seasonId;
  return {
    id: idOf(opp),
    company: refName(company, "—"),
    code: idOf(opp).slice(-8).toUpperCase(),
    tag: refName(season, ""),
    title: opp.title || "—",
    college: Array.isArray(opp.departments) ? opp.departments.join(", ") : opp.departments || "—",
    ects: "",
    weeks: season?.startDate ? `${fmtDate(season.startDate, language)} – ${fmtDate(season.endDate, language)}` : "",
    fit: "—",
    note: opp.reviewNotes || opp.notes || "",
    seats: (opp.tracks || []).reduce((sum, tr) => sum + num(tr.seats), 0),
    tracks,
    submitted: `Submitted ${fmtDate(opp.submittedAt || opp.updatedAt, language)}${opp.createdBy ? ` by ${personName(opp.createdBy)}` : ""}`,
    mentor: (opp.tracks || []).map((tr) => personName(tr.mentor || tr.mentorId, "")).filter(Boolean).join(", "),
    description: opp.description || "",
    status: normStatus(opp.status),
  };
}
import { downloadText } from "../data/validation";
import DetailModal from "../Component/DetailModal";

const text = {
  en: {
    eyebrow: "Accreditation desk / Curricular governance / Active cycle review",
    title: "Opportunity Accreditation & Approvals",
    subtitle: "Review, inspect curriculum alignment, and approve corporate internship opportunities for academic credit.",
    rate: "Accreditation rate", target: "Target", capacity: "Capacity verified", seats: "Seats",
    sla: "Review SLA", overdue: "Overdue (>48h)", standards: "KSU Syllabus Standards 2024", export: "Export Dossier (ZIP)",
    pending: "Pending Approval", approved: "Approved", returned: "Returned", rejected: "Rejected",
    search: "Filter by opportunity title, corporate...", cycle: "Cycle: Fall Cohort 2024-2025", alignment: "Alignment: High to Low",
    fit: "Syllabus Fit", discrepancies: "Discrepancies Flagged", subtracks: "Approved sub-tracks & capacity",
    totalSeats: "Total accredited seats", submitted: "Submitted", mentor: "Designated Mentor",
    approve: "Approve Opportunity", returnNotes: "Return with Notes", reject: "Reject", inspect: "Inspect Full Syllabus",
    panelTitle: "Return Opportunity for Revision", panelSub: "Curricular Inspection Summary",
    inspection: "Requested Inspection", deviation: "Identified Deviations from KSU Criteria",
    cause: "Primary Cause / Category", causeValue: "Academic Syllabus Misalignment",
    notes: "Notes & Required Revisions", notesHelp: "Visible to Company Admin",
    notesText: "1. Provide official CV and engineering charter registration for Track 2 supervisor credentials\n2. Adjust syllabus module 3 to ensure full-stack deployment tasks are assessed below week 8",
    attachment: "Dean's Curricular Guidelines Attachment", certify: "I certify under Academic Council Bylaws that this opportunity needs curriculum revisiting and log an editable entry in the college registry.",
    cancel: "Cancel", submit: "Submit Academic Revision Request",
  },
  ar: {
    eyebrow: "مكتب الاعتماد / الحوكمة المنهجية / مراجعة الدورة النشطة",
    title: "اعتماد الفرص والموافقات",
    subtitle: "راجع الفرص التدريبية وافحص توافق المنهج واعتمدها للرصيد الأكاديمي.",
    rate: "معدل الاعتماد", target: "المستهدف", capacity: "السعة الموثّقة", seats: "مقعد",
    sla: "مدة المراجعة", overdue: "متأخرة (>48 ساعة)", standards: "معايير منهج جامعة الملك سعود 2024", export: "تصدير الملف (ZIP)",
    pending: "بانتظار الاعتماد", approved: "معتمدة", returned: "مُعادة", rejected: "مرفوضة",
    search: "تصفية حسب الفرصة أو الشركة...", cycle: "الدورة: دفعة خريف 2024-2025", alignment: "التوافق: من الأعلى للأدنى",
    fit: "توافق المنهج", discrepancies: "ملاحظات مخالفة", subtracks: "المسارات المعتمدة والسعة",
    totalSeats: "إجمالي المقاعد المعتمدة", submitted: "قدّمت", mentor: "المشرف المحدد",
    approve: "اعتماد الفرصة", returnNotes: "إعادة بملاحظات", reject: "رفض", inspect: "فحص المنهج كاملًا",
    panelTitle: "إعادة الفرصة للمراجعة", panelSub: "ملخص الفحص المنهجي",
    inspection: "الفحص المطلوب", deviation: "المخالفات المحددة مقابل معايير الجامعة",
    cause: "السبب الرئيسي / التصنيف", causeValue: "عدم توافق المنهج الأكاديمي",
    notes: "الملاحظات والتعديلات المطلوبة", notesHelp: "تظهر لمسؤول الشركة",
    notesText: "1. تقديم سيرة ذاتية رسمية وميثاق هندسي لمشرف المسار 2\n2. تعديل الوحدة 3 لضمان تقييم مهام النشر الكامل قبل الأسبوع الثامن",
    attachment: "مرفق إرشادات المنهج من العمادة", certify: "أقر بموجب لوائح المجلس الأكاديمي بأن الفرصة تحتاج مراجعة منهجية وأسجل ذلك في سجل الكلية.",
    cancel: "إلغاء", submit: "إرسال طلب المراجعة الأكاديمية",
  },
};

function StatusBadge({ status }) {
  const tone = status === "Approved" ? "bg-teal-50 text-teal-700" : status === "Returned" ? "bg-blue-50 text-blue-700" : status === "Rejected" ? "bg-rose-50 text-rose-700" : "bg-blue-700 text-white";
  return <span className={`rounded-full px-3 py-1 text-[10px] font-semibold ${tone}`}>{status}</span>;
}

export default function CollegeApprovals() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [tab, setTab] = useState("Pending Approval");
  const { data: items, loading, error, reload } = useApi(async () => asList(await opportunitiesApi.list(), "opportunities").map((o) => toItem(o, language)), [language], { initial: [] });
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState(null);
  const [notes, setNotes] = useState("");
  const [certified, setCertified] = useState(false);
  const [toast, setToast] = useState("");
  const [syllabus, setSyllabus] = useState(null);
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportDossier() {
    const lines = items.map((i) => [i.company, i.title, i.fit, i.status, i.tracks.join(" | ")].join(","));
    downloadText("accreditation-dossier.csv", ["company,title,syllabus_fit,status,tracks", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير ملف الاعتماد" : "Dossier exported");
  }

  const counts = ["Pending Approval", "Approved", "Returned", "Rejected"].reduce((acc, key) => ({ ...acc, [key]: items.filter((i) => i.status === key).length }), {});
  const totalSeats = items.reduce((sum, i) => sum + i.seats, 0);
  const approvedSeats = items.filter((i) => i.status === "Approved").reduce((sum, i) => sum + i.seats, 0);
  const decided = counts.Approved + counts.Returned + counts.Rejected;
  const visible = items.filter((item) => item.status === tab && (!query || `${item.title} ${item.company}`.toLowerCase().includes(query.toLowerCase())));

  async function changeStatus(id, status, note = "") {
    setActionError("");
    try {
      if (status === "Approved") await opportunitiesApi.approve(id, note);
      else if (status === "Returned") await opportunitiesApi.return(id, note);
      else if (status === "Rejected") await opportunitiesApi.reject(id, note);
      await reload();
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs"><strong className="text-slate-900">{decided ? Math.round((counts.Approved / decided) * 1000) / 10 : 0}%</strong> <span className="text-slate-500">{t.rate} · {t.target}</span></span>
        <span className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs"><strong className="text-slate-900">{approvedSeats} / {totalSeats}</strong> <span className="text-slate-500">{t.capacity} ({t.seats})</span></span>
        <span className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700"><Clock3 size={12} className="me-1 inline" /><strong>{counts["Pending Approval"]}</strong> {t.pending}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[["Pending Approval", t.pending], ["Approved", t.approved], ["Returned", t.returned], ["Rejected", t.rejected]].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${tab === key ? "bg-blue-700 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{label}<span className="rounded-full bg-white/20 px-1.5 text-[10px]">{counts[key]}</span></button>
        ))}
        <span className="ms-auto flex items-center gap-2 text-[10px] text-slate-500"><FileText size={13} />{t.standards}<button type="button" onClick={exportDossier} className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:bg-slate-50"><Download size={12} />{t.export}</button></span>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <label className="flex min-w-[260px] flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.alignment}</option><option>Alignment: Low to High</option></select>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.cycle}</option></select>
        <SlidersHorizontal size={15} className="text-slate-500" />
      </div>

      <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
      {loading && <Loading />}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {visible.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><FileText size={18} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-900">{item.company}</span><span className="rounded bg-teal-100 px-2 py-0.5 text-[9px] font-semibold text-teal-700">{item.tag}</span><StatusBadge status={item.status} /></div>
                  <p className="mt-1 text-[10px] text-slate-500">{item.code}</p>
                  <h2 className="mt-2 text-sm font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-1 text-[11px] text-slate-500">{item.college} • <span className="font-bold text-blue-700">{item.ects}</span> • {item.weeks}</p>
                </div>
                <div className="text-end"><p className="text-[10px] text-slate-500">{t.fit}</p><p className="text-lg font-bold text-slate-900">{item.fit}</p><p className="text-[9px] text-rose-600">{item.note}</p></div>
              </div>
              <div className="mt-3 rounded-lg bg-slate-50 p-3"><div className="flex justify-between text-[10px] font-semibold text-slate-600"><span>{t.subtracks}</span><span className="text-blue-700">{item.seats} {t.totalSeats}</span></div><ul className="mt-2 grid gap-1 sm:grid-cols-2">{item.tracks.map((track) => <li key={track} className="flex items-center gap-1.5 text-[10px] text-slate-700"><Check size={11} className="text-teal-600" />{track}</li>)}</ul></div>
              <p className="mt-2 text-[10px] text-slate-500">☑ {item.submitted}<br />☑ {item.mentor}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => changeStatus(item.id, "Approved")} className="flex items-center gap-1 rounded-lg bg-teal-700 px-4 py-2 text-[10px] font-semibold text-white"><Check size={12} />{t.approve}</button>
                <button type="button" onClick={() => { setPanel(item); setCertified(false); setNotes(""); }} className="flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-[10px] font-semibold text-slate-600">↩ {t.returnNotes}</button>
                <button type="button" onClick={() => { const why = window.prompt(language === "ar" ? "سبب الرفض:" : "Reason for rejection:"); if (why !== null) changeStatus(item.id, "Rejected", why); }} className="flex items-center gap-1 rounded-lg px-4 py-2 text-[10px] font-semibold text-rose-700 hover:bg-rose-50"><X size={12} />{t.reject}</button>
                <button type="button" onClick={() => setSyllabus(item)} className="ms-auto text-[10px] font-semibold text-blue-700 hover:underline">{t.inspect} ↗</button>
              </div>
            </article>
          ))}
          {visible.length === 0 && <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">—</div>}
        </div>

        {panel && (
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-4">
            <div className="flex items-start justify-between gap-2"><h2 className="text-sm font-bold text-slate-900">{t.panelTitle}</h2><button type="button" onClick={() => setPanel(null)} className="text-slate-400"><X size={16} /></button></div>
            <p className="mt-1 text-[10px] font-semibold text-blue-700">{panel.company} • {panel.code}</p>
            <div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-700">{t.panelSub}</p><div className="mt-2 grid grid-cols-2 gap-2 text-center"><div className="rounded bg-white p-2"><p className="text-[9px] text-slate-500">{t.inspection}</p><p className="text-sm font-bold text-slate-900">9 Students</p></div><div className="rounded bg-white p-2"><p className="text-[9px] text-slate-500">{t.fit}</p><p className="text-sm font-bold text-rose-700">86% ({t.reject})</p></div></div></div>
            <p className="mt-3 text-[10px] font-bold text-slate-700">{t.deviation}</p>
            
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.cause}<select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal"><option>{t.causeValue}</option><option>Capacity mismatch</option><option>Mentor credentials</option></select></label>
            <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.notes}<span className="float-right font-normal text-slate-400">{t.notesHelp}</span><textarea rows={5} value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-normal leading-5 outline-none focus:border-blue-500" /></label>
                        <label className="mt-3 flex items-start gap-2 text-[10px] leading-5 text-slate-700"><input type="checkbox" checked={certified} onChange={(event) => setCertified(event.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-blue-700" />{t.certify}</label>
            <div className="mt-4 flex gap-2"><button type="button" onClick={() => setPanel(null)} className="flex-1 rounded-lg border border-slate-200 px-4 py-2 text-[11px] font-semibold text-slate-600">{t.cancel}</button><button type="button" disabled={!certified} onClick={async () => { if (await changeStatus(panel.id, "Returned", notes)) { setPanel(null); } }} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-[11px] font-semibold text-white disabled:opacity-50">➤ {t.submit}</button></div>
          </aside>
        )}
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
      <DetailModal open={Boolean(syllabus)} title={syllabus?.title || ""} onClose={() => setSyllabus(null)}>
        {syllabus && <div className="space-y-2 text-xs"><p><strong className="text-slate-800">{syllabus.company}</strong> • {syllabus.code}</p><p>{syllabus.weeks} • {syllabus.ects} • {t.fit}: {syllabus.fit}</p><p className="font-semibold text-slate-700">{t.subtracks}</p><ul className="list-disc ps-5">{syllabus.tracks.map((track) => <li key={track}>{track}</li>)}</ul><p className="text-slate-500">{syllabus.submitted}<br />{syllabus.mentor}</p></div>}
      </DetailModal>
    </section>
  );
}
