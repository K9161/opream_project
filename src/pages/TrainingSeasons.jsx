import { useState } from "react";
import { useI18n } from "../useI18n";
import { seasonsApi, asList, useApi, useAction } from "../api";
import { fmtDate, idOf, statusKey, statusText } from "../api/format";
import ApiState, { ErrorBox } from "../Component/ApiState";

export default function TrainingSeasons() {
  const { t, language } = useI18n();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const action = useAction();
  const { data: seasons, loading, error, reload } = useApi(async () => asList(await seasonsApi.list(), "seasons"), [], { initial: [] });

  async function run(fn) {
    try {
      await action.run(fn);
      await reload();
    } catch {
      // shown via action.error
    }
  }

  function createSeason(event) {
    event.preventDefault();
    if (!name.trim() || !startDate || !endDate) return;
    run(async () => {
      await seasonsApi.create({ title: name.trim(), startDate: new Date(startDate).toISOString(), endDate: new Date(endDate).toISOString() });
      setName("");
      setStartDate("");
      setEndDate("");
    });
  }

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-xl font-bold text-slate-900">Training Seasons</h1>
      <form onSubmit={createSeason} className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="flex-1 min-w-[220px] text-xs font-semibold text-slate-700">
          Season name
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500" placeholder="e.g. Spring 2027" />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Start
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-2 block rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          End
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-2 block rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </label>
        <button type="submit" disabled={!name.trim() || !startDate || !endDate || action.busy} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{t("saveChanges")}</button>
      </form>
      <ErrorBox message={action.error} />
      <ApiState loading={loading} error={error} onRetry={reload} empty={!seasons.length}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {seasons.map((season) => {
            const id = idOf(season);
            const st = statusKey(season.status);
            return (
              <article key={id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900">{season.title || season.name}</h2>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">{statusText(season.status)}</span>
                </div>
                <p className="mt-3 text-xs text-slate-500">{fmtDate(season.startDate, language)} → {fmtDate(season.endDate, language)}</p>
                {season.applicationsCount !== undefined && <p className="mt-2 text-xs font-semibold text-slate-700">{season.applicationsCount} applications</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {st.includes("draft") && <button disabled={action.busy} onClick={() => run(() => seasonsApi.publish(id))} className="rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800">Publish</button>}
                  {/(published|open|active)/.test(st) && <button disabled={action.busy} onClick={() => run(() => seasonsApi.close(id, { force: false, reason: "Closed by college admin" }))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">Close</button>}
                  {st.includes("closed") && <button disabled={action.busy} onClick={() => run(() => seasonsApi.archive(id))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">Archive</button>}
                </div>
              </article>
            );
          })}
        </div>
      </ApiState>
    </section>
  );
}
