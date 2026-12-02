import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Plus, Trash2 } from "lucide-react";
import { useI18n } from "../useI18n";
import { mentorsApi, opportunitiesApi, seasonsApi, asItem, asList, useApi } from "../api";
import { myCompanyId } from "../api/company";
import { fmtDate, idOf, num, personName, refName, statusKey, statusText } from "../api/format";
import { ErrorBox } from "../Component/ApiState";

const EMPTY_TRACKS = [{ name: "Track 1", seats: 1, lead: "" }];
const EMPTY_BASICS = { title: "", description: "", seasonId: "", departments: "" };

async function loadWizardData() {
  const [seasons, mentors, opps] = await Promise.all([
    seasonsApi.list().catch(() => []),
    mentorsApi.list(myCompanyId() || undefined).catch(() => []),
    opportunitiesApi.list(),
  ]);
  return {
    seasons: asList(seasons, "seasons"),
    mentors: asList(mentors, "mentors"),
    opportunities: asList(opps, "opportunities"),
  };
}

const text = {
  en: { crumb: "Opportunities / Post New Opportunity / Accreditation Wizard", title: "Create Internship Opportunity", draft: "Draft • Auto-saved 2 mins ago", save: "Save Draft", studentView: "Student View", discard: "Discard",
    s1: "Basic Details", s1sub: "Title, terms & schedule", s2: "Academic Conditions", s2sub: "GPA, dept, skill sets", s3: "Tracks & Quotas", s3sub: "Role cohorts allocation", s4: "Accreditation Review", s4sub: "Dean sign-off packet",
    tracksTitle: "Track Cohorts & Seat Distribution", live: "Live Allocation", add: "Add Track", balance: "Seat Allocation Balance", unallocated: "1 Unallocated Seat", seats: "Total Seats", allocated: "90% Allocated",
    track: "Track", seatQuota: "Seat Quota", mentorLead: "Mentor Lead", addAnother: "+ Add Another Track Specialization",
    credit: "Institutional Credit Configuration", hours: "Weekly Contact Hours", hoursVal: "35 hrs / week", equiv: "Standard 4-Credit Equiv.", modality: "Workplace Modality", modalityVal: "Hybrid (3 In-Office)", place: "Riyadh HQ - Digital Hub", ratio: "Supervision Ratio", ratioVal: "1 : 3.3 Interns", compliant: "Accreditation Compliant",
    back: "Back to Conditions", proceed: "Proceed to Accreditation Review", summary: "Program Summary", preview: "Step 4 Preview",
    details: "1. Opportunity Details", detailsVal: "Cloud Architecture & Full Stack", dates: "Jan 12, 2025 – May 15, 2025", eligibility: "2. Academic Eligibility", gpa: "Min. GPA Cutoff", gpaVal: "3.20 / 4.00", dept: "Affiliation Dept", deptVal: "Software & Cloud", skills: "Required Skills", skillsVal: "6 Verified",
    quotas: "3. Capacity Quotas", buffer: "Buffer / Unallocated", protocol: "Accreditation Audit Protocol", protocolText: "Upon submission, opportunity specifications will route automatically to the College Dean of Academic Affairs for syllabus alignment and corporate safety clearance.",
    submit: "Submit for Dean Approval", turnaround: "Estimated Dean Review Turnaround: 24-48 Hours", signatory: "Primary Company Signatory", officer: "Enterprise HR • Verified Officer" },
  ar: { crumb: "الفرص / نشر فرصة جديدة / معالج الاعتماد", title: "إنشاء فرصة تدريب", draft: "مسودة • حفظ تلقائي قبل دقيقتين", save: "حفظ المسودة", studentView: "عرض الطالب", discard: "إلغاء",
    s1: "البيانات الأساسية", s1sub: "العنوان والمدة والجدول", s2: "الشروط الأكاديمية", s2sub: "المعدل والقسم والمهارات", s3: "المسارات والحصص", s3sub: "توزيع الدفعات", s4: "مراجعة الاعتماد", s4sub: "حزمة توقيع العميد",
    tracksTitle: "مسارات التدريب وتوزيع المقاعد", live: "توزيع مباشر", add: "إضافة مسار", balance: "توازن توزيع المقاعد", unallocated: "مقعد غير مخصص", seats: "إجمالي المقاعد", allocated: "90% موزعة",
    track: "المسار", seatQuota: "حصة المقاعد", mentorLead: "المشرف المسؤول", addAnother: "+ إضافة تخصص مسار آخر",
    credit: "إعداد الرصيد الأكاديمي", hours: "ساعات التواصل الأسبوعية", hoursVal: "35 ساعة / أسبوع", equiv: "ما يعادل 4 ساعات معتمدة", modality: "نمط العمل", modalityVal: "هجين (3 أيام بالمقر)", place: "الرياض HQ - المركز الرقمي", ratio: "نسبة الإشراف", ratioVal: "1 : 3.3 متدربين", compliant: "متوافق مع الاعتماد",
    back: "العودة للشروط", proceed: "المتابعة لمراجعة الاعتماد", summary: "ملخص البرنامج", preview: "معاينة الخطوة 4",
    details: "1. تفاصيل الفرصة", detailsVal: "هندسة السحابة والواجهات", dates: "12 يناير 2025 – 15 مايو 2025", eligibility: "2. الأهلية الأكاديمية", gpa: "حد المعدل الأدنى", gpaVal: "3.20 / 4.00", dept: "القسم", deptVal: "البرمجيات والسحابة", skills: "المهارات المطلوبة", skillsVal: "6 موثّقة",
    quotas: "3. حصص السعة", buffer: "احتياطي / غير مخصص", protocol: "بروتوكول تدقيق الاعتماد", protocolText: "عند الإرسال، تُوجَّه مواصفات الفرصة تلقائيًا إلى عميد الشؤون الأكاديمية لمراجعة توافق المنهج والسلامة المؤسسية.",
    submit: "إرسال لاعتماد العميد", turnaround: "المدة المتوقعة للمراجعة: 24-48 ساعة", signatory: "المُوقّع الرئيسي للشركة", officer: "مسؤول الموارد البشرية • موثّق" },
};

export default function CompanyOpportunities() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const navigate = useNavigate();
  const [tracks, setTracks] = useState(EMPTY_TRACKS);
  const [basics, setBasics] = useState(EMPTY_BASICS);
  const [editingId, setEditingId] = useState(null);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const { data, error, reload } = useApi(loadWizardData, [], { initial: { seasons: [], mentors: [], opportunities: [] } });
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function buildBody() {
    return {
      seasonId: basics.seasonId || idOf(data.seasons[0]),
      title: basics.title.trim(),
      description: basics.description.trim(),
      departments: basics.departments.split(",").map((d) => d.trim()).filter(Boolean),
      tracks: tracks.map((tr) => ({ title: tr.name, seats: tr.seats, ...(tr.lead ? { mentorId: tr.lead } : {}) })),
    };
  }

  // Saves the draft (create or update) and returns its id.
  async function saveDraft() {
    const body = buildBody();
    if (!body.title || !body.seasonId) {
      setActionError(language === "ar" ? "العنوان والموسم مطلوبان." : "Title and season are required.");
      setStep(1);
      return null;
    }
    setBusy(true);
    setActionError("");
    try {
      let id = editingId;
      if (id) await opportunitiesApi.update(id, body);
      else {
        const created = asItem(await opportunitiesApi.create(body), "opportunity");
        id = idOf(created);
        setEditingId(id);
      }
      notify(language === "ar" ? "تم حفظ المسودة" : "Draft saved");
      reload();
      return id;
    } catch (err) {
      setActionError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function submitForApproval() {
    const id = await saveDraft();
    if (!id) return;
    try {
      await opportunitiesApi.submit(id);
      notify(language === "ar" ? "تم الإرسال للاعتماد" : "Submitted for approval");
      discard();
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  function discard() {
    setEditingId(null);
    setBasics(EMPTY_BASICS);
    setTracks(EMPTY_TRACKS);
    setStep(1);
  }

  function edit(opp) {
    setEditingId(idOf(opp));
    setBasics({
      title: opp.title || "",
      description: opp.description || "",
      seasonId: idOf(opp.season || opp.seasonId) || String(opp.seasonId || ""),
      departments: Array.isArray(opp.departments) ? opp.departments.join(", ") : opp.departments || "",
    });
    setTracks((opp.tracks || []).map((tr) => ({ name: tr.title, seats: num(tr.seats), lead: idOf(tr.mentor || tr.mentorId) || String(tr.mentorId || "") })));
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function lifecycle(opp, action) {
    setActionError("");
    try {
      await opportunitiesApi[action](idOf(opp));
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  function addTrack() {
    setTracks((p) => [...p, { name: `Track ${p.length + 1}`, seats: 1, lead: "" }]);
    notify(language === "ar" ? "تمت إضافة مسار جديد" : "Track added");
  }

  function updateSeat(index, value) { setTracks((p) => p.map((item, i) => (i === index ? { ...item, seats: Number(value) || 0 } : item))); }
  const total = tracks.reduce((sum, item) => sum + item.seats, 0);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.crumb}</p><h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-semibold text-slate-900">{t.title}<span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold text-slate-600">{editingId ? (language === "ar" ? "تعديل مسودة" : "Editing draft") : (language === "ar" ? "جديدة" : "New")}</span></h1></div><div className="flex gap-2"><button type="button" disabled={busy} onClick={saveDraft} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.save}</button><button type="button" disabled={!editingId} onClick={() => navigate(`/internship/${editingId}`)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.studentView}</button><button type="button" onClick={() => { discard(); notify(language === "ar" ? "تم تجاهل المسودة" : "Draft discarded"); }} className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100">{t.discard}</button></div></div>
      <div className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-4">
        {[[1, t.s1, t.s1sub], [2, t.s2, t.s2sub], [3, t.s3, t.s3sub], [4, t.s4, t.s4sub]].map(([n, label, sub]) => <button key={n} type="button" onClick={() => setStep(n)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-start ${step === n ? "bg-blue-700 text-white" : n < step ? "bg-teal-50 text-teal-700" : "bg-slate-50 text-slate-500"}`}><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${step === n ? "bg-white text-blue-700" : "bg-white"}`}>{n < step ? <Check size={12} /> : n}</span><span><span className="block text-[10px] font-bold">{n < step ? "VERIFIED" : n === step ? "IN PROGRESS" : "FINAL"}</span><span className="block text-[11px] font-semibold">{label}</span><span className="block text-[9px] opacity-80">{sub}</span></span></button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
          {step <= 2 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">{step === 1 ? t.s1 : t.s2}</h2>
              {step === 1 ? (
                <div className="mt-3 grid gap-3">
                  <label className="text-[11px] font-semibold text-slate-700">{language === "ar" ? "عنوان الفرصة" : "Opportunity title"} *
                    <input value={basics.title} onChange={(e) => setBasics({ ...basics, title: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" />
                  </label>
                  <label className="text-[11px] font-semibold text-slate-700">{language === "ar" ? "الموسم التدريبي" : "Training season"} *
                    <select value={basics.seasonId || idOf(data.seasons[0])} onChange={(e) => setBasics({ ...basics, seasonId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal">
                      {data.seasons.map((x) => <option key={idOf(x)} value={idOf(x)}>{x.title || x.name} ({fmtDate(x.startDate, language)})</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-slate-700">{language === "ar" ? "الوصف" : "Description"}
                    <textarea rows={4} value={basics.description} onChange={(e) => setBasics({ ...basics, description: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" />
                  </label>
                </div>
              ) : (
                <label className="mt-3 block text-[11px] font-semibold text-slate-700">{language === "ar" ? "الأقسام المستهدفة (مفصولة بفواصل)" : "Eligible departments (comma separated)"}
                  <input value={basics.departments} onChange={(e) => setBasics({ ...basics, departments: e.target.value })} placeholder="CS, IS, IT" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" />
                </label>
              )}
              <div className="mt-4 flex justify-end"><button type="button" onClick={() => setStep(step + 1)} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{t.proceed.split(" ")[0]} →</button></div>
            </div>
          )}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-900">{t.tracksTitle} <span className="ms-1 rounded bg-teal-100 px-2 py-0.5 text-[9px] font-semibold text-teal-700">{t.live}</span></h2><button type="button" onClick={addTrack} className="flex items-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-[10px] font-semibold text-white hover:bg-blue-800"><Plus size={12} />{t.add}</button></div>
            <div className="mt-4 rounded-lg bg-slate-50 p-3"><div className="flex justify-between text-[10px] font-semibold text-slate-600"><span>{t.balance} </span><span>{total} {t.seats}</span></div><div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200">{tracks.map((track, i) => <span key={track.name} style={{ width: `${total ? (track.seats / total) * 100 : 0}%`, background: ["#1d4ed8", "#0f8b83", "#64748b"][i % 3] }} />)}</div></div>
            <div className="mt-3 space-y-2">{tracks.map((track, i) => <div key={i} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/60 p-3"><span className="text-slate-400">≡</span><span className="min-w-[180px] flex-1"><span className="block text-[9px] font-semibold text-slate-500">{t.track} {i + 1}</span><input value={track.name} onChange={(e) => setTracks((p) => p.map((item, j) => (j === i ? { ...item, name: e.target.value } : item)))} className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900" /></span><label className="text-[9px] text-slate-500">{t.seatQuota}<input type="number" min={0} value={track.seats} onChange={(e) => updateSeat(i, e.target.value)} className="ms-2 w-16 rounded border border-slate-200 px-2 py-1 text-xs font-bold text-slate-900" /></label><label className="text-[9px] text-slate-500">{t.mentorLead}<select value={track.lead} onChange={(e) => setTracks((p) => p.map((item, j) => (j === i ? { ...item, lead: e.target.value } : item)))} className="ms-2 w-40 rounded border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-800"><option value="">—</option>{data.mentors.map((m) => <option key={idOf(m)} value={idOf(m)}>{personName(m)}</option>)}</select></label><button type="button" onClick={() => setTracks((p) => p.filter((_, j) => j !== i))} className="text-slate-400"><Trash2 size={14} /></button></div>)}</div>
            <button type="button" onClick={addTrack} className="mt-3 w-full rounded-lg bg-blue-50 py-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100">{t.addAnother}</button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold text-slate-900">{t.credit}</h2><div className="mt-3 grid gap-3 sm:grid-cols-3"><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.hours}</p><p className="text-sm font-bold text-slate-900">{t.hoursVal}</p><p className="text-[9px] text-teal-700">{t.equiv}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.modality}</p><p className="text-sm font-bold text-slate-900">{t.modalityVal}</p><p className="text-[9px] text-slate-500">{t.place}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.ratio}</p><p className="text-sm font-bold text-slate-900">{t.ratioVal}</p><p className="text-[9px] text-teal-700">{t.compliant}</p></div></div></div>
          <div className="flex flex-wrap justify-between gap-2"><button type="button" onClick={() => setStep(2)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">← {t.back}</button><button type="button" onClick={() => setStep(4)} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{t.proceed} →</button></div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.summary}</h2><span className="rounded bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">{t.preview}</span></div>
            {[[t.details, basics.title || "—", refName(data.seasons.find((x) => idOf(x) === (basics.seasonId || idOf(data.seasons[0]))), "")], [t.eligibility, `${t.dept}: ${basics.departments || "—"}`], [t.quotas, tracks.map((x) => `${x.name}: ${x.seats} Seats`).join(" • ")]].map(([label, val, sub]) => <div key={label} className="border-t border-slate-100 py-3 first:border-0"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-600">{label}</p><button type="button" onClick={() => setStep(label === t.details ? 1 : label === t.eligibility ? 2 : 3)} className="text-[9px] font-semibold text-blue-700 hover:underline">Edit</button></div><p className="mt-1 text-[11px] font-semibold text-slate-900">{val}</p>{sub && <p className="text-[10px] text-slate-500">{sub}</p>}</div>)}
            <div className="rounded-lg bg-blue-50 p-3"><p className="text-[10px] font-bold text-blue-800">🛡 {t.protocol}</p><p className="mt-1 text-[9px] leading-5 text-slate-600">{t.protocolText}</p></div>
            <button type="button" disabled={busy} onClick={submitForApproval} className="mt-3 w-full rounded-lg bg-blue-700 py-3 text-xs font-semibold text-white disabled:opacity-50">➤ {t.submit}</button><p className="mt-1 text-center text-[9px] text-slate-400">{t.turnaround}</p>
            <p className="mt-3 flex items-center gap-2 text-[10px]"><span className="flex h-7 w-7 items-center justify-center rounded bg-teal-100 text-[9px] font-bold text-teal-700">RG</span><span><strong className="block text-slate-800">{t.signatory}</strong><span className="text-slate-500">{t.officer}</span></span></p>
          </div>
          {[1, 2].map((n) => <div key={n} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-[10px] shadow-sm"><span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-700 text-white"><Check size={12} /></span><strong>{n === 1 ? t.s1 : t.s2}</strong><span className="text-slate-500">• {n === 1 ? (basics.title || "—") : (basics.departments || "—")}</span></span><button type="button" onClick={() => setStep(n)} className="text-blue-700 hover:underline">Show Details ⌄</button></div>)}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">{language === "ar" ? "فرص الشركة" : "Company opportunities"}</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[700px] text-start text-xs">
            <thead className="bg-slate-50 text-slate-500"><tr>{[language === "ar" ? "العنوان" : "Title", language === "ar" ? "الموسم" : "Season", language === "ar" ? "المقاعد" : "Seats", language === "ar" ? "الحالة" : "Status", ""].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.opportunities.map((opp) => {
                const st = statusKey(opp.status);
                return (
                  <tr key={idOf(opp)} className="border-t border-slate-100">
                    <td className="px-3 py-3 font-semibold text-slate-900">{opp.title}</td>
                    <td className="px-3 py-3 text-slate-600">{refName(opp.season || opp.seasonId, "—")}</td>
                    <td className="px-3 py-3 text-slate-600">{(opp.tracks || []).reduce((sum, tr) => sum + num(tr.seats), 0)}</td>
                    <td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-700">{statusText(opp.status)}</span></td>
                    <td className="px-3 py-3"><div className="flex flex-wrap justify-end gap-1.5">
                      {/(draft|return)/.test(st) && <button type="button" onClick={() => edit(opp)} className="rounded border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-700">{language === "ar" ? "تعديل" : "Edit"}</button>}
                      {/(draft|return)/.test(st) && <button type="button" onClick={() => lifecycle(opp, "submit")} className="rounded bg-blue-700 px-2 py-1 text-[10px] font-semibold text-white">{language === "ar" ? "إرسال" : "Submit"}</button>}
                      {/(published|active|open|approved)/.test(st) && <button type="button" onClick={() => lifecycle(opp, "pause")} className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">{language === "ar" ? "إيقاف مؤقت" : "Pause"}</button>}
                      {/paus/.test(st) && <button type="button" onClick={() => lifecycle(opp, "resume")} className="rounded bg-teal-700 px-2 py-1 text-[10px] font-semibold text-white">{language === "ar" ? "استئناف" : "Resume"}</button>}
                      {!/(closed|draft|reject)/.test(st) && <button type="button" onClick={() => lifecycle(opp, "close")} className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700">{language === "ar" ? "إغلاق" : "Close"}</button>}
                    </div></td>
                  </tr>
                );
              })}
              {data.opportunities.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">—</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
