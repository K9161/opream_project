import { useState } from "react";
import { Award, BadgeCheck, CalendarClock, CircleCheck, CircleX, Download, Eye, Flag, RotateCcw, SearchX, ShieldCheck, TrendingUp, TriangleAlert, UsersRound } from "lucide-react";
import { Badge, Button, Card, Confirm, DetailList, EmptyState, Meter, Modal, Pagination, SearchInput, Select, Toast } from "./components/ui";
import { initials } from "./data/demoNames";
import { COHORT, MAJORS, PASS_ATTENDANCE, PASS_SCORE, TRAINING_DAYS, attendance, buildDemoResults, grade, passed } from "./data/results";
import { useToast } from "./hooks/useToast";
import { useT } from "./i18n/useT";
import { downloadCsv } from "./utils/csv";

const ALL = "All";
const PAGE_SIZE = 5;
const NO_FILTERS = { query: "", major: ALL, status: ALL };

export default function StudentResults() {
  const { t } = useT();
  const [results] = useState(buildDemoResults);
  const [issued, setIssued] = useState([]);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type, row }
  const [toast, showToast] = useToast();

  const passing = results.filter(passed);
  const toIssue = passing.filter((row) => !issued.includes(row.id));
  const average = results.reduce((sum, row) => sum + row.score, 0) / results.length;
  const needle = filters.query.trim().toLowerCase();
  const visible = results.filter((row) =>
    (!needle || [row.name, row.id, row.company].some((text) => text.toLowerCase().includes(needle))) &&
    (filters.major === ALL || row.major === filters.major) &&
    (filters.status === ALL || passed(row) === (filters.status === "Pass"))
  );
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = visible.slice(start, start + PAGE_SIZE);
  const setFilter = (key) => (value) => { setFilters((previous) => ({ ...previous, [key]: value })); setPage(1); };
  const clear = () => { setFilters(NO_FILTERS); setPage(1); };
  const close = () => setDialog(null);

  function issue(list) {
    // API: أرسل طلب إصدار الشهادات؛ الخادم وحده يتحقق من الأهلية ويولّد رقم الشهادة.
    setIssued((previous) => [...new Set([...previous, ...list.map((row) => row.id)])]);
    close();
    showToast(t("{n} certificates marked as issued in this demo list.", { n: list.length }));
  }
  function exportCsv() {
    downloadCsv("student-results.csv", ["Student name", "Academic ID", "Major", "Hosting Company", "Final Score", "Attendance %", "Status"].map((head) => t(head)),
      visible.map((row) => [row.name, row.id, t(row.major), row.company, row.score.toFixed(1), attendance(row), t(passed(row) ? "Pass" : "Fail")]));
  }

  const stats = [
    ["Cohort Enrolled", results.length, "", "100% Final Review Complete", "text-ca-teal", UsersRound, "bg-ca-lav2 text-ca-navy"],
    ["Overall Pass Rate", `${((passing.length / results.length) * 100).toFixed(1)}%`, "text-ca-teal", t("{n} cleared institutional threshold", { n: passing.length }), "text-[#444b5d]", CircleCheck, "bg-[#d3f8f3] text-ca-teal"],
    ["Academic Deficiencies", results.length - passing.length, "text-ca-red", "Below score or <75% attendance", "text-ca-red", Flag, "bg-ca-rose text-ca-red"],
    ["Average Cohort Score", average.toFixed(1), "text-ca-navy", "+2.1% vs Spring 2024", "text-ca-teal", TrendingUp, "bg-ca-lav2 text-ca-navy"],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-[12px] font-medium tracking-wide uppercase">{t("Academics")} / {t("Evaluations & Cohorts")} / <b className="text-ca-navy">{t("Grade Rollup")}</b></p>
          <h1 className="text-[26px] font-semibold">{t("Student Performance & Final Results")}</h1>
          <p className="text-[14px] text-[#444b5d]">{t("Official gradebook, multi-criteria assessment rollups, and institutional certificate issuance for {cohort} cohort.", { cohort: t(COHORT) })}</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="soft" icon={Download} disabled={!visible.length} onClick={exportCsv}>{t("Export Master CSV")}</Button><Button variant="navy" icon={BadgeCheck} disabled={!toIssue.length} onClick={() => setDialog({ type: "batch" })}>{t("Batch Issue Eligible ({n})", { n: toIssue.length })}</Button></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, valueColor, note, noteColor, Icon, iconClass]) => (
          <Card key={label} as="div" className="flex items-center justify-between gap-3 p-4">
            <div><p className="text-[12px] font-medium tracking-wide text-[#444b5d] uppercase">{t(label)}</p><p className={`text-[32px] leading-tight font-bold ${valueColor}`}>{value}{label === "Average Cohort Score" && <span className="text-[14px] font-normal text-[#444b5d]">/100</span>}</p><p className={`text-[12px] ${noteColor}`}>{t(note)}</p></div>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${iconClass}`}><Icon size={21} aria-hidden="true" /></span>
          </Card>
        ))}
      </div>

      <Card as="div" className="grid gap-2 p-4 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <SearchInput value={filters.query} onChange={setFilter("query")} placeholder={t("Search")} />
        <Select label={t("Cohort")} value={COHORT} onChange={() => {}} options={[{ value: COHORT, label: t("Cohort: {name}", { name: t(COHORT) }) }]} />
        <Select label={t("Major")} value={filters.major} onChange={setFilter("major")} options={[{ value: ALL, label: t("All Majors") }, ...MAJORS.map((value) => ({ value, label: t(value) }))]} />
        <Select label={t("Status")} value={filters.status} onChange={setFilter("status")} options={[{ value: ALL, label: t("All Results ({n})", { n: results.length }) }, { value: "Pass", label: t("Pass") }, { value: "Fail", label: t("Fail") }]} />
        <Button variant="pale" icon={RotateCcw} aria-label={t("Clear filters")} title={t("Clear filters")} onClick={clear} />
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-ca-lav px-4 pt-4 pb-1">
          <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{t("Cohort Grade Rollup Ledger")}</span><Badge tone="lav">{t("{n} Evaluated Candidates Displayed", { n: rows.length })}</Badge></p>
          <p className="flex flex-wrap gap-x-4 text-[12px]"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ca-teal" />{t("Pass Criteria: ≥{score} Score AND ≥{attendance}% Attendance", { score: PASS_SCORE, attendance: PASS_ATTENDANCE })}</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ca-red" />{t("Fail: Below threshold")}</span></p>
        </div>
        {rows.length === 0 ? <EmptyState icon={SearchX} title={t("No results match these filters.")}><Button onClick={clear}>{t("Clear filters")}</Button></EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-[14px]">
              <thead className="bg-ca-lav text-[12px] tracking-wide text-ca-muted uppercase"><tr>{["Student Name & Academic ID", "Hosting Company", "Final Score (/100)", "Attendance %", "Status", "Administrative Actions"].map((head) => <th key={head} scope="col" className="px-4 py-3 text-start font-semibold last:text-end">{t(head)}</th>)}</tr></thead>
              <tbody>
                {rows.map((row) => {
                  const ok = passed(row);
                  const rate = attendance(row);
                  const lowScore = row.score < PASS_SCORE;
                  const lowRate = rate < PASS_ATTENDANCE;
                  return (
                    <tr key={row.id} className={`border-b border-ca-lav ${ok ? "" : "bg-[#fff8f6]"}`}>
                      <td className="px-4 py-4"><div className="flex items-center gap-3"><span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[14px] font-semibold ${ok ? "bg-[#e6ebf8] text-ca-navy" : "bg-[#ffdad6] text-ca-red"}`}>{initials(row.name)}</span><div><p className="flex items-center gap-1.5 font-semibold">{row.name}{!ok && <TriangleAlert size={14} className="text-ca-red" aria-hidden="true" />}</p><p className="text-[12px]"><code dir="ltr" className="text-ca-muted">{row.id}</code> <span className={ok ? "text-ca-navy" : "text-ca-muted"}>• {t(row.major)}</span></p></div></div></td>
                      <td className="px-4"><p>{row.company}</p><p className="text-[12px] text-ca-muted">{t(row.unit)}</p></td>
                      <td className="px-4"><p><b className={lowScore ? "text-ca-red" : ""}>{row.score.toFixed(1)}</b> <span className="text-[12px] text-ca-muted">/ 100</span></p><p className={`text-[12px] font-semibold ${lowScore ? "text-ca-red" : "text-ca-teal"}`}>{t(grade(row.score))}</p></td>
                      <td className="w-44 px-4"><div className="flex items-center gap-2"><Meter value={rate} label={t("Attendance %")} color={lowRate ? "bg-ca-red" : "bg-ca-teal"} className="h-2 w-16" /><b className={lowRate ? "text-ca-red" : ""}>{rate}%</b></div><p className={`text-[12px] ${lowRate ? "text-ca-red" : "text-[#444b5d]"}`}>{lowRate ? t("Below {n}% Requirement", { n: PASS_ATTENDANCE }) : t("{days} / {total} Days Logged", { days: row.days, total: TRAINING_DAYS })}</p></td>
                      <td className="px-4"><Badge tone={ok ? "mintSoft" : "red"} icon={ok ? CircleCheck : CircleX}>{t(ok ? "Pass" : "Fail")}</Badge></td>
                      <td className="px-4"><div className="flex justify-end gap-1.5"><Button small variant="soft" icon={Eye} onClick={() => setDialog({ type: "view", row })}>{t("View Breakdown")}</Button>{issued.includes(row.id) ? <Button small variant="mint" icon={CircleCheck} disabled>{t("Issued")}</Button> : <Button small variant={ok ? "navy" : "soft"} icon={Award} disabled={!ok} onClick={() => setDialog({ type: "issue", row })}>{t("Issue Certificate")}</Button>}</div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-ca-lav px-4 py-2.5 text-[13px]"><span>{t("Showing {from} to {to} of {total} candidates", { from: rows.length ? start + 1 : 0, to: start + rows.length, total: visible.length })} • {t("Accreditation Standards V3.2")}</span><Pagination page={current} pages={pages} onChange={setPage} /></div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ca-navy"><ShieldCheck size={18} aria-hidden="true" />{t("Institutional Accreditation & Evaluation Mandate")}</h2>
          <p className="mt-1 text-[14px] leading-6 text-[#444b5d]">{t("Graduation transcripts require dual sign-off from both the appointed Corporate Mentor and the Department Academic Evaluator. To be eligible for the College of Computer and Information Sciences (CCIS) Practical Internship Certificate, the candidate must achieve a composite grade of ≥60.0% and an audited attendance rate of ≥75.0%. Candidates tagged with institutional deficiency require remedial enrollment.")}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-ca-muted"><span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-ca-teal" aria-hidden="true" />{t("Dean Academic Affairs Digital Signature: VALID")}</span><span className="flex items-center gap-1.5"><CalendarClock size={14} className="text-ca-navy" aria-hidden="true" />{t("Last Audited: Today, 14:32 AST")}</span></p>
          <p className="mt-2 text-[12px] text-ca-muted">{t("DEMO DATA · For visual demonstration only")}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[12px] font-medium tracking-wide uppercase">{t("Credential Batch Engine")}</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{t("Certificate Queue")}</h2><Badge tone="mint">{t("Demo")}</Badge></div>
          <p className="mt-2 text-[14px] text-[#444b5d]">{t("{ready} certificates prepared for issuance. {issued} issued in this session. {held} flagged files held.", { ready: toIssue.length, issued: issued.length, held: results.length - passing.length })}</p>
          <p className="mt-3 flex justify-between gap-2 rounded-lg bg-ca-lav p-2.5 text-[12px] font-medium"><span>{t("National Credential Hub")}</span><span className="text-ca-amber">{t("Not connected yet")}</span></p>
        </Card>
      </div>

      {dialog?.type === "view" && (
        <Modal title={dialog.row.name} subtitle={dialog.row.id} icon={Eye} onClose={close}>
          <DetailList items={[["Major", t(dialog.row.major)], ["Hosting Company", dialog.row.company], ["Final Score", `${dialog.row.score.toFixed(1)} / 100`], ["Grade", t(grade(dialog.row.score))], ["Attendance %", `${attendance(dialog.row)}%`], ["Days logged", `${dialog.row.days} / ${TRAINING_DAYS}`], ["Status", t(passed(dialog.row) ? "Pass" : "Fail")], ["Certificate", t(issued.includes(dialog.row.id) ? "Issued" : "Not issued")]].map(([label, value]) => [t(label), value])} />
        </Modal>
      )}
      {dialog?.type === "issue" && <Confirm title={t("Issue certificate for {name}?", { name: dialog.row.name })} body={t("The student passed the score and attendance requirements.")} confirmLabel={t("Issue Certificate")} icon={Award} onConfirm={() => issue([dialog.row])} onClose={close} />}
      {dialog?.type === "batch" && <Confirm title={t("Issue {n} certificates?", { n: toIssue.length })} body={t("Every student who passed and has no certificate yet will be included, on all pages and regardless of filters.")} confirmLabel={t("Batch Issue Eligible ({n})", { n: toIssue.length })} icon={Award} onConfirm={() => issue(toIssue)} onClose={close} />}
      <Toast message={toast} />
    </div>
  );
}
