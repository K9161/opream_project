import { useState } from "react";
import { CalendarDays, Plus, Video, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { interviewsApi, mentorsApi, opportunitiesApi, asList, downloadFile, useApi } from "../api";
import { applicantRow, loadApplicants, myCompanyId } from "../api/company";
import { fmtTime, idOf, personName, statusKey, studentOf } from "../api/format";
import { ErrorBox, Loading } from "../Component/ApiState";

function monday(offset = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1 + offset * 7);
  return d;
}

async function loadInterviews(language) {
  const [interviews, mentors, opps] = await Promise.all([
    interviewsApi.list(),
    mentorsApi.list(myCompanyId() || undefined).catch(() => []),
    opportunitiesApi.list().catch(() => []),
  ]);
  const list = asList(interviews, "interviews");
  const applicants = (await loadApplicants(asList(opps, "opportunities"))).map((a) => applicantRow(a, language));
  const interviewedIds = new Set(list.map((i) => String(i.applicationId?._id || i.applicationId || idOf(i.application))));
  return {
    interviews: list,
    mentors: asList(mentors, "mentors"),
    // Candidates still waiting for an interview.
    pending: applicants.filter((a) => !interviewedIds.has(a.id) && !/(reject|withdraw|accept|placed)/.test(a.statusKey)),
  };
}

const text = {
  en: { eyebrow: "Enterprise admission pipeline / Academic cycle 2024-25", title: "Interview Scheduler", subtitle: "Coordinate technical synchs and candidate evaluations across internal mentors and engineering interview panels.", today: "Today", range: "Nov 17 – Nov 23, 2024", interviewer: "Interviewer: All Lead Mentors", schedule: "Schedule Interview", pending: "Pending Interviews", pendingSub: "Drag and drop candidate to calendar slot or click to schedule.", allTrack: "All Track", video: "Confirmed Video Sync", onsite: "On-Site Technical Panel", review: "Architecture Review", conflict: "Double-Booked Conflict", timezone: "Timezone: AST (UTC+3)", slots: "14 Slots Available", free: "Free Slot", integration: "Calendar Integration", integrationText: "Auto-synced with Outlook / Google Calendar for confirmed mentors.", modalTitle: "Schedule Technical Interview", modalSub: "Assign a panel, mode and verified slot for the shortlisted candidate.", candidate: "Candidate", date: "Date & Time", mode: "Mode", panel: "Interview Panel", notes: "Panel Notes", confirm: "Confirm Interview" },
  ar: { eyebrow: "مسار القبول المؤسسي / الدورة الأكاديمية 2024-25", title: "جدولة المقابلات", subtitle: "نسّق اللقاءات التقنية وتقييمات المتقدمين مع المشرفين الداخليين وألوحة المقابلات الهندسية.", today: "اليوم", range: "17 – 23 نوفمبر 2024", interviewer: "المشرف: كل المشرفين الرئيسيين", schedule: "جدولة مقابلة", pending: "مقابلات بانتظار الجدولة", pendingSub: "اسحب المتقدم إلى خانة في التقويم أو اضغط جدولة.", allTrack: "كل المسارات", video: "لقاء فيديو مؤكد", onsite: "لوحة تقنية في المقر", review: "مراجعة معمارية", conflict: "تعارض حجز مزدوج", timezone: "التوقيت: الرياض (UTC+3)", slots: "14 خانة متاحة", free: "خانة حرة", integration: "مزامنة التقويم", integrationText: "مزامنة تلقائية مع Outlook / Google للمشرفين المؤكدين.", modalTitle: "جدولة مقابلة تقنية", modalSub: "أسند اللوحة والنمط والخانة الموثقة للمتقدم المؤهل.", candidate: "المتقدم", date: "التاريخ والوقت", mode: "النمط", panel: "لوحة المقابلة", notes: "ملاحظات اللوحة", confirm: "تأكيد المقابلة" },
};

export default function CompanyInterviews() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [modal, setModal] = useState(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const { data, loading, error, reload } = useApi(() => loadInterviews(language), [language], { initial: { interviews: [], mentors: [], pending: [] } });
  const PENDING_INTERVIEWS = data.pending.map((p) => ({ ...p, pref: p.date }));
  const weekStart = monday(weekOffset);
  const weekDays = [0, 1, 2, 3, 4].map((i) => { const d = new Date(weekStart); d.setDate(d.getDate() + i); return d; });
  const scheduled = data.interviews.map((iv) => {
    const at = new Date(iv.scheduledAt);
    const dayIndex = weekDays.findIndex((d) => d.toDateString() === at.toDateString());
    const app = iv.application || iv.applicationId;
    return {
      id: idOf(iv),
      raw: iv,
      day: dayIndex,
      hour: at.getHours(),
      at,
      title: personName(studentOf(app) || iv.student || iv.candidate, "Candidate"),
      mentor: personName(iv.interviewer || iv.interviewerId, ""),
      kind: /(reschedule)/.test(statusKey(iv.status)) ? "conflict" : /complete/.test(statusKey(iv.status)) ? "onsite" : "video",
      duration: iv.durationMinutes || 45,
    };
  }).filter((x) => x.day >= 0);
  const [actionError, setActionError] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [view, setView] = useState("Weekly");
  const [trackFilter, setTrackFilter] = useState(t.allTrack);
  const [form, setForm] = useState({ candidate: "", date: "", mode: "Video Sync", panel: "", notes: "", duration: 45 });

  async function confirm() {
    const applicationId = form.candidate || PENDING_INTERVIEWS[0]?.id;
    const interviewerId = form.panel || idOf(data.mentors[0]);
    if (!applicationId || !interviewerId || !form.date) {
      setActionError(language === "ar" ? "اختر المتقدم والمشرف والموعد." : "Pick a candidate, an interviewer and a date.");
      return;
    }
    setActionError("");
    try {
      await interviewsApi.schedule({
        applicationId,
        interviewerId,
        scheduledAt: new Date(form.date).toISOString(),
        durationMinutes: Number(form.duration) || 45,
      });
      setModal(null);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function slotAction(slot, action) {
    setActionError("");
    try {
      if (action === "confirm") await interviewsApi.confirm(slot.id);
      if (action === "reschedule") {
        const value = window.prompt(language === "ar" ? "الموعد الجديد (YYYY-MM-DD HH:MM):" : "New time (YYYY-MM-DD HH:MM):");
        if (!value) return;
        await interviewsApi.reschedule(slot.id, new Date(value.replace(" ", "T")).toISOString());
      }
      if (action === "complete") {
        const score = window.prompt(language === "ar" ? "درجة المقابلة (0-100):" : "Interview score (0-100):");
        if (score === null) return;
        const notes = window.prompt(language === "ar" ? "ملاحظات:" : "Notes:") || "";
        await interviewsApi.complete(slot.id, Number(score), notes);
      }
      if (action === "ics") {
        await downloadFile(interviewsApi.icsPath(slot.id), "interview.ics");
        return;
      }
      setSelectedSlot(null);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-xl text-sm text-slate-500">{t.subtitle}</p></div><button type="button" onClick={() => setModal(true)} className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white"><Plus size={14} />{t.schedule}</button></div>
        <div className="mt-4 flex flex-wrap items-center gap-2"><button type="button" onClick={() => setView("Weekly")} className={`rounded-lg px-3 py-2 text-[10px] font-semibold ${view === "Weekly" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Weekly View</button><button type="button" onClick={() => setView("Monthly")} className={`rounded-lg px-3 py-2 text-[10px] font-semibold ${view === "Monthly" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Monthly</button><button type="button" onClick={() => setView("Daily")} className={`rounded-lg px-3 py-2 text-[10px] font-semibold ${view === "Daily" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Daily</button><span className="mx-2 h-5 w-px bg-slate-200" /><button type="button" onClick={() => { setView("Weekly"); setWeekOffset(0); }} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600">{t.today}</button><span className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700"><button type="button" onClick={() => setWeekOffset((w) => w - 1)}>‹</button> <CalendarDays size={11} className="mx-1 inline" />{weekDays[0].toLocaleDateString()} – {weekDays[4].toLocaleDateString()} <button type="button" onClick={() => setWeekOffset((w) => w + 1)}>›</button></span><select className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] text-slate-700"><option>{t.interviewer}</option></select></div>
      </div>
      <ErrorBox message={error || (!modal && actionError)} onRetry={error ? reload : undefined} />
      {loading && <Loading />}
      {selectedSlot && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs">
          <strong className="text-slate-900">{selectedSlot.title}</strong>
          <span className="text-slate-600">{selectedSlot.at.toLocaleString()} • {selectedSlot.mentor} • {selectedSlot.raw.status}</span>
          <span className="ms-auto flex flex-wrap gap-1.5">
            <button type="button" onClick={() => slotAction(selectedSlot, "confirm")} className="rounded bg-blue-700 px-3 py-1.5 text-[10px] font-semibold text-white">{language === "ar" ? "تأكيد" : "Confirm"}</button>
            <button type="button" onClick={() => slotAction(selectedSlot, "reschedule")} className="rounded border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-700">{language === "ar" ? "إعادة جدولة" : "Reschedule"}</button>
            <button type="button" onClick={() => slotAction(selectedSlot, "complete")} className="rounded bg-teal-700 px-3 py-1.5 text-[10px] font-semibold text-white">{language === "ar" ? "إنهاء وتقييم" : "Complete & score"}</button>
            <button type="button" onClick={() => slotAction(selectedSlot, "ics")} className="rounded border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-700">.ics</button>
            <button type="button" onClick={() => setSelectedSlot(null)} className="px-2 text-slate-400"><X size={14} /></button>
          </span>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.pending} <span className="ms-1 rounded-full bg-teal-100 px-2 py-0.5 text-[9px] text-teal-700">{PENDING_INTERVIEWS.length}</span></h2><span className="text-slate-400">≡</span></div><p className="mt-1 text-[9px] text-slate-500">{t.pendingSub}</p><div className="mt-3 flex gap-1"><button type="button" onClick={() => setTrackFilter(t.allTrack)} className={`rounded px-2 py-1 text-[9px] font-semibold ${trackFilter === t.allTrack ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>{t.allTrack}</button><button type="button" onClick={() => setTrackFilter("Full Stack")} className={`rounded px-2 py-1 text-[9px] font-semibold ${trackFilter === "Full Stack" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Full Stack</button><button type="button" onClick={() => setTrackFilter("Cloud/Data")} className={`rounded px-2 py-1 text-[9px] font-semibold ${trackFilter === "Cloud/Data" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Cloud/Data</button></div>
            <div className="mt-3 space-y-2">{PENDING_INTERVIEWS.filter((p) => trackFilter === t.allTrack || p.track.toLowerCase().includes(trackFilter.split("/")[0].toLowerCase())).map((p) => <div key={p.id} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-2"><span className="text-slate-400">≡</span><span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold text-slate-800">{p.name}</span><span className="block text-[9px] text-slate-500">{p.track} • {p.opportunity}</span><span className="mt-1 flex items-center gap-1 text-[9px] text-blue-700">📅 {p.pref}</span></span><button type="button" onClick={() => { setModal(true); setForm({ ...form, candidate: p.id }); }} className="text-[9px] font-semibold text-blue-700">{t.schedule}</button></div>)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-[9px] text-slate-600 shadow-sm"><p className="font-bold text-slate-800">▣ {t.integration}</p><p className="mt-1">{t.integrationText}</p></div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
          <div className="flex flex-wrap gap-3 border-b border-slate-100 px-4 py-3 text-[9px]"><span className="text-slate-500">● {t.video}</span><span className="text-teal-700">● {t.onsite}</span><span className="text-blue-700">● {t.review}</span><span className="text-rose-700">● {t.conflict}</span><span className="ms-auto text-slate-500">{t.timezone}</span><span className="font-semibold text-teal-700">{t.slots}</span></div>
          <div className="grid min-w-[600px] grid-cols-6 border-b border-slate-100 text-center text-[9px] font-semibold text-slate-500"><div className="py-2">TIME</div>{weekDays.map((d) => { const today = d.toDateString() === new Date().toDateString(); return <div key={d.toISOString()} className={`py-2 ${today ? "bg-blue-50 text-blue-700" : ""}`}>{d.toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", { weekday: "short", day: "numeric" })}</div>; })}</div>
          {[9, 10, 11, 12, 13, 14, 15, 16].map((hour) => <div key={hour} className="grid min-w-[600px] grid-cols-6 border-b border-slate-100">
            <div className="py-6 text-[9px] text-slate-400">{String(hour).padStart(2, "0")}:00 {hour < 12 ? "AM" : "PM"}</div>
            {[0, 1, 2, 3, 4].map((day) => {
              const slot = scheduled.find((s) => s.day === day && s.hour === hour);
              return <div key={day} className="min-h-[62px] border-s border-slate-50 p-1">{slot ? <div role="button" tabIndex={0} onClick={() => setSelectedSlot(slot)} className={`cursor-pointer rounded p-1.5 text-[9px] leading-tight ${slot.kind === "conflict" ? "bg-rose-50 text-rose-700" : slot.kind === "onsite" ? "bg-teal-700 text-white" : "bg-blue-700 text-white"}`}><strong className="block">{fmtTime(slot.at, language)} • {slot.duration}m</strong><span className="block">{slot.title}</span><span className="block opacity-80">{slot.mentor}</span>{slot.kind === "conflict" && <span className="mt-1 block rounded bg-rose-700 px-1 py-0.5 text-center text-white">Reschedule requested</span>}</div>  : null}</div>;
            })}
          </div>)}
        </div>
      </div>

      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-sm font-bold text-slate-900">{t.modalTitle}</h2><p className="text-[10px] text-slate-500">{t.modalSub}</p></div><button type="button" onClick={() => setModal(null)} className="text-slate-400"><X size={18} /></button></div>
        <label className="mt-4 block text-[10px] font-semibold text-slate-700">{t.candidate}<select value={form.candidate || PENDING_INTERVIEWS[0]?.id || ""} onChange={(e) => setForm({ ...form, candidate: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">{PENDING_INTERVIEWS.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.opportunity}</option>)}</select></label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-[10px] font-semibold text-slate-700">{t.date}<input type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label><label className="text-[10px] font-semibold text-slate-700">{t.mode}<select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"><option>Video Sync</option><option>On-Site Technical Panel</option><option>Architecture Review</option></select></label></div>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.panel}<select value={form.panel || idOf(data.mentors[0])} onChange={(e) => setForm({ ...form, panel: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">{data.mentors.map((m) => <option key={idOf(m)} value={idOf(m)}>{personName(m)}</option>)}</select></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.notes}<textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label>
        <div className="mt-4 flex justify-end gap-3 border-t border-slate-100 pt-4">{actionError && <p role="alert" className="me-auto self-center text-[11px] text-rose-700">{actionError}</p>}<button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">Cancel</button><button type="button" onClick={confirm} className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white"><Video size={14} />{t.confirm}</button></div>
      </div></div>}
    </section>
  );
}
