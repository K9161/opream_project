import { useState } from "react";
import { Clock3, MapPin } from "lucide-react";
import { useI18n } from "../useI18n";
import DetailModal from "../Component/DetailModal";
import { applicationsApi, offersApi, asList, useApi, useAction } from "../api";
import { applicationTitle, companyOf, fmtDate, idOf, initials, opportunityOf, refName, statusKey, statusText } from "../api/format";
import ApiState from "../Component/ApiState";

export default function Applications() {
  const { t } = useI18n();
  const [detail, setDetail] = useState(null);
  const { language } = useI18n();
  const action = useAction();
  const { data, loading, error, reload } = useApi(async () => {
    const [apps, offers] = await Promise.all([
      applicationsApi.mine(),
      offersApi.mine().catch(() => []),
    ]);
    return { apps: asList(apps, "applications"), offers: asList(offers, "offers") };
  }, [], { initial: { apps: [], offers: [] } });

  const allApplications = data.apps.map((item) => {
    const opp = opportunityOf(item) || {};
    const companyName = refName(companyOf(item) || companyOf(opp), "");
    const trackId = item.trackId || item.track;
    const trackObj = (opp.tracks || []).find((tr) => idOf(tr) === String(trackId)) || (typeof trackId === "object" ? trackId : null);
    const offer = data.offers.find((o) => idOf(o.application || o.applicationId) === idOf(item) || String(o.applicationId) === idOf(item));
    return {
      id: idOf(item),
      raw: item,
      offer,
      title: applicationTitle(item),
      organization: companyName || "—",
      shortName: initials(companyName || applicationTitle(item)),
      track: trackObj?.title || (typeof trackId === "string" && trackId.length < 40 ? trackId : "—"),
      location: opp.location || "—",
      date: fmtDate(item.submittedAt || item.createdAt, language),
      status: item.status,
    };
  });

  async function run(fn) {
    try {
      await action.run(fn);
      setDetail(null);
      await reload();
    } catch {
      // message shown from action.error
    }
  }

  return (
    <section className="mx-auto max-w-6xl">
      <h1 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-6">
        {t("applications")}
      </h1>

      {action.error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{action.error}</p>}
      <ApiState loading={loading} error={error} onRetry={reload} empty={!allApplications.length} emptyLabel={t("noResults")}>
      <div className="space-y-3">
        {allApplications.map((app) => (
          <article
            key={app.id}
            className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold">
                {app.shortName}
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs text-slate-500 block mb-0.5">
                  {app.organization}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mb-1">
                  {app.title}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-medium text-slate-400">
                      {t("track")}
                    </span>
                    <p className="font-semibold text-slate-800">{app.track}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" />
                    <span className="font-semibold text-slate-800">
                      {app.location}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock3 size={12} className="text-slate-400" />
                    <span className="text-[10px] font-medium text-slate-400">{t("registrationDate")}</span>
                    <span className="font-semibold text-slate-800">{app.date}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetail(app)}
                className="shrink-0 self-start rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                {t("viewDetails")}
              </button>
            </div>
          </article>
        ))}
      </div>
      </ApiState>

      <DetailModal
        open={Boolean(detail)}
        title={t("applicationDetails")}
        onClose={() => setDetail(null)}
        footer={detail && (
          <div className="flex flex-wrap gap-2">
            {detail.offer && statusKey(detail.offer.status || "pending") === "pending" && (
              <>
                <button disabled={action.busy} onClick={() => run(() => offersApi.decline(idOf(detail.offer)))} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{language === "ar" ? "رفض العرض" : "Decline offer"}</button>
                <button disabled={action.busy} onClick={() => run(() => offersApi.accept(idOf(detail.offer)))} className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800">{language === "ar" ? "قبول العرض" : "Accept offer"}</button>
              </>
            )}
            {!/(withdrawn|rejected|accepted|placed|cancel)/.test(statusKey(detail.status)) && (
              <button disabled={action.busy} onClick={() => run(() => applicationsApi.withdraw(detail.id))} className="rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700">{t("withdrawApplication")}</button>
            )}
          </div>
        )}
      >
        {detail && (
          <>
            <p className="text-base font-semibold text-slate-900">{detail.title}</p>
            <p className="text-sm text-slate-500">{detail.organization}</p>
            <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <span><strong className="text-slate-800">{t("track")}:</strong> {detail.track}</span>
              <span><strong className="text-slate-800">{t("location")}:</strong> {detail.location}</span>
              <span><strong className="text-slate-800">{t("registrationDate")}:</strong> {detail.date}</span>
              <span><strong className="text-slate-800">{t("status")}:</strong> {statusText(detail.status) || t("submitted")}</span>
              {detail.offer && <span className="sm:col-span-2"><strong className="text-slate-800">{language === "ar" ? "العرض" : "Offer"}:</strong> {statusText(detail.offer.status || "pending")}</span>}
            </div>
          </>
        )}
      </DetailModal>
    </section>
  );
}
