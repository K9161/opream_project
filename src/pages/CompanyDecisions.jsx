import { useState } from "react";
import { Check, Download, ShieldCheck } from "lucide-react";
import { useI18n } from "../useI18n";
import { applicationsApi, opportunitiesApi, asList, useApi } from "../api";
import { applicantRow, loadApplicants } from "../api/company";
import { idOf, num, statusKey, statusText } from "../api/format";
import { ErrorBox, Loading } from "../Component/ApiState";

async function loadDecisions(language) {
  const opps = asList(await opportunitiesApi.list(), "opportunities");
  const apps = (await loadApplicants(opps)).map((a) => applicantRow(a, language));
  // Seats per track: capacity vs accepted.
  const tracks = [];
  opps.forEach((o) => (o.tracks || []).forEach((tr) => {
    const trId = idOf(tr);
    const accepted = apps.filter((a) => a.opportunityId === idOf(o) && String(a.raw.trackId?._id || a.raw.trackId || "") === trId && /(accept|offer|placed)/.test(a.statusKey)).length;
    tracks.push({ id: trId, opportunity: o.title, title: tr.title, seats: num(tr.seats), accepted });
  }));
  const rows = apps
    .filter((a) => !/(withdraw|cancel)/.test(a.statusKey) && !/^(submitted|pending)$/.test(a.statusKey))
    .map((a) => {
      const track = tracks.find((tr) => tr.id === String(a.raw.trackId?._id || a.raw.trackId || "")) || { seats: 0, accepted: 0 };
      const percent = track.seats ? Math.min(100, Math.round((track.accepted / track.seats) * 100)) : 0;
      const s = a.statusKey;
      return {
        ...a,
        score: a.rating ?? a.examScore ?? "—",
        eval: a.opportunity,
        seats: `${Math.max(0, track.seats - track.accepted)} / ${track.seats}`,
        percent,
        status: statusText(a.raw.status),
        actions: /(accept|offer)/.test(s) ? ["Revoke"] : /reject/.test(s) ? [] : ["Accept", "Waitlist", "Reject"],
      };
    });
  return { rows, tracks };
}
import { downloadText } from "../data/validation";

const text = {
  en: { eyebrow: "Recruitment & Admission / Final Decisions", title: "Admission Decision Board", binding: "Binding Protocol", auto: "Auto-Roll Waitlist", roll: "Roll-in on offer expiry: ON", export: "Export Roster", finalize: "Finalize Roster", shortlisted: "Shortlisted Candidates", search: "Filter by candidate or university...", candidate: "Candidate profile", track: "Assigned track", status: "Status", seats: "Seat quota counter", action: "Admission protocol action", accept: "Accept", waitlist: "Waitlist", reject: "Reject", resend: "Resend Offer", revoke: "Revoke", showing: "Showing 4 of 4 prioritized evaluations", avg: "Average Cohort Score: 4.58 / 5.00", batch: "Applicants ready for batch offer notification", batchText: "Batch action triggers simultaneous corporate portal signing links and candidate SMS alerts.", review: "Review Waitlist Roster (2)", dispatch: "Dispatch Batch Decisions", compliance: "Institutional Accreditation & ECTS Compliance", complianceText: "Admission decisions are automatically synchronized with College Academic Affairs for official course registration and ECTS credit allotment." },
  ar: { eyebrow: "التوظيف والقبول / القرارات النهائية", title: "لوحة قرارات القبول", binding: "بروتوكول ملزم", auto: "القائمة الاحتياطية التلقائية", roll: "التحويل عند انتهاء العرض: مُفعّل", export: "تصدير السجل", finalize: "اعتماد القائمة النهائية", shortlisted: "المرشحون المؤهلون", search: "تصفية بالمتقدم أو الجامعة...", candidate: "ملف المتقدم", track: "المسار المسند", status: "الحالة", seats: "عدّاد حصص المقاعد", action: "إجراء بروتوكول القبول", accept: "قبول", waitlist: "قائمة انتظار", reject: "رفض", resend: "إعادة إرسال العرض", revoke: "إلغاء العرض", showing: "عرض 4 من 4 تقييمات ذات أولوية", avg: "متوسط درجة الدفعة: 4.58 / 5.00", batch: "متقدمون جاهزون لإشعار العرض الجماعي", batchText: "يُطلق الإجراء الجماعي روابط التوقيع على بوابة الشركة وإشعارات SMS للمتقدمين في وقت واحد.", review: "مراجعة قائمة الانتظار (2)", dispatch: "إرسال القرارات الجماعية", compliance: "الامتثال للاعتماد المؤسسي وECTS", complianceText: "تُزامن قرارات القبول تلقائيًا مع شؤون الكلية الأكاديمية للتسجيل الرسمي واعتماد ساعات ECTS." },
};

export default function CompanyDecisions() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const { data, loading, error, reload } = useApi(() => loadDecisions(language), [language], { initial: { rows: [], tracks: [] } });
  const [query, setQuery] = useState("");
  const [actionError, setActionError] = useState("");
  const rows = data.rows.filter((r) => !query || `${r.name} ${r.uni}`.toLowerCase().includes(query.toLowerCase()));
  const [waitlist, setWaitlist] = useState(true);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportRoster() {
    const lines = rows.map((r) => [r.name, r.track, r.status, r.score, r.seats].join(","));
    downloadText("admission-roster.csv", ["candidate,track,status,score,seats", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير سجل القبول" : "Roster exported");
  }

  // POST /api/applications/:id/decision
  async function act(id, action) {
    const decision = { Accept: "accept", Waitlist: "waitlist", Reject: "reject", Revoke: "revoke" }[action];
    setActionError("");
    try {
      await applicationsApi.decide(id, decision, decision === "reject" ? { rejectionCode: "NOT_SELECTED" } : {});
      notify(`${action} ✓`);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.eyebrow}</p><h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-semibold text-slate-900">{t.title}<span className="rounded bg-blue-700 px-2 py-0.5 text-[9px] font-semibold text-white">{t.binding}</span></h1><p className="mt-1 max-w-xl text-sm text-slate-500">Issue binding corporate admission offers, manage track quotas, and route reserve applicants to the institutional waitlist.</p></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setWaitlist(!waitlist)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[10px] font-semibold text-slate-700">{t.auto}<span className={`relative h-5 w-9 rounded-full ${waitlist ? "bg-teal-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white ${waitlist ? "end-0.5" : "start-0.5"}`} /></span><span className="block text-[8px] text-slate-500">{t.roll}</span></button><button type="button" onClick={exportRoster} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => notify(language === "ar" ? "تم اعتماد القائمة النهائية" : "Roster finalized")} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><ShieldCheck size={14} />{t.finalize}</button></div>
      </div>
      <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
      {loading && <Loading />}
      <div className="grid gap-3 sm:grid-cols-3">
        {data.tracks.map((tr) => {
          const full = tr.seats && tr.accepted >= tr.seats;
          const pct = tr.seats ? Math.min(100, (tr.accepted / tr.seats) * 100) : 0;
          return (
            <div key={tr.id || tr.title} className={`rounded-xl border p-4 shadow-sm ${full ? "border-rose-100 bg-rose-50/50" : "border-slate-200 bg-white"}`}>
              <p className="text-[9px] font-semibold uppercase text-slate-500">{tr.opportunity}</p>
              <p className="text-sm font-bold text-slate-900">{tr.title}</p>
              <p className={`mt-2 text-xl font-bold ${full ? "text-rose-700" : "text-slate-900"}`}>{tr.accepted} <span className="text-xs text-slate-500">/ {tr.seats} Seats Accepted</span></p>
              <div className="mt-2 h-2 rounded-full bg-slate-100"><div className={`h-full rounded-full ${full ? "bg-rose-600" : "bg-blue-700"}`} style={{ width: `${pct}%` }} /></div>
            </div>
          );
        })}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4"><h2 className="text-sm font-bold text-slate-900">{t.shortlisted} <span className="ms-1 rounded bg-blue-100 px-2 py-0.5 text-[9px] text-blue-700">{rows.length} Candidates</span></h2><label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400">⌕<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className="w-52 bg-transparent text-xs text-slate-700 outline-none" /></label></div>
        <table className="w-full min-w-[900px] text-start text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{[t.candidate, t.track, t.status, t.seats, t.action].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-slate-100"><td className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{row.initials}</span><span><span className="block font-semibold text-slate-900">{row.name}</span><span className="block text-[10px] text-slate-500">{row.uni}</span><span className="text-[9px] text-blue-700">★ {row.score} • {row.eval}</span></span></div></td><td className="px-4 py-4 text-xs font-semibold text-slate-700">{row.track}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${/(accept|offer)/.test(statusKey(row.status)) ? "bg-teal-100 text-teal-700" : "bg-blue-50 text-blue-700"}`}>● {row.status}</span></td><td className="px-4 py-4"><span className={`text-[10px] font-bold ${row.percent === 100 ? "text-rose-700" : "text-teal-700"}`}>Seats Left: {row.seats}</span><div className="mt-1 h-1.5 w-28 rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${row.percent}%`, backgroundColor: row.percent === 100 ? "#e11d48" : "#0f8b83" }} /></div><span className="mt-1 block text-[9px] text-slate-500">{row.percent}% full</span></td><td className="px-4 py-4"><div className="flex flex-wrap gap-1.5">{row.actions.map((a) => <button key={a} type="button" onClick={() => act(row.id, a)} disabled={row.percent === 100 && a === "Accept"} className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold ${a === "Accept" ? "bg-teal-700 text-white" : a === "Revoke" ? "bg-rose-50 text-rose-700" : "border border-slate-200 bg-slate-50 text-slate-600"} disabled:opacity-40`}>{a}</button>)}</div>{row.percent === 100 && <span className="mt-1 block text-[9px] text-slate-400">Recommend instant waitlist roll</span>}</td></tr>)}</tbody></table>
        <div className="flex justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>{rows.length} / {data.rows.length}</span></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-800 p-4 text-white"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 font-bold">2</span><span><strong className="block text-xs">{t.batch}</strong><span className="text-[10px] text-slate-300">{t.batchText}</span></span></div><div className="flex gap-2"><button type="button" onClick={() => setQuery("")} className="rounded-lg bg-white/10 px-4 py-2 text-[10px] font-semibold">{t.review}</button><button type="button" onClick={async () => { const ids = data.rows.filter((r) => /(shortlist|interview)/.test(r.statusKey)).map((r) => r.id); if (!ids.length) return; try { await applicationsApi.bulkDecide(ids, "accept"); notify(language === "ar" ? "تم إرسال القرارات الجماعية" : "Batch decisions dispatched"); reload(); } catch (err) { setActionError(err.message); } }} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-[10px] font-semibold"><Check size={12} />{t.dispatch}</button></div></div>
      <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4"><p className="flex items-center gap-2 text-xs font-bold text-teal-800"><ShieldCheck size={14} />{t.compliance}</p><p className="mt-1 text-[10px] text-slate-600">{t.complianceText}</p></div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
