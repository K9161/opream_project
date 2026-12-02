import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCheck, ChevronRight, CircleHelp, Clock, Lock, Timer } from "lucide-react";
import { useI18n } from "../useI18n";
import DetailModal from "../Component/DetailModal";
import { applicationsApi, examsApi, opportunitiesApi, asItem, asList, useApi } from "../api";
import { fmtDate, idOf, num, opportunityOf } from "../api/format";
import ApiState from "../Component/ApiState";

// There is no "list my exams" endpoint, so exam ids are collected from the student's
// applications (application.exam / examId, or the opportunity's exam) and loaded one by one.
function examIdsFrom(app, opp) {
  const ids = [app.exam, app.examId, app.exams, opp?.exam, opp?.examId, opp?.exams]
    .flat()
    .filter(Boolean)
    .map((value) => (typeof value === "object" ? idOf(value) : String(value)));
  return ids.filter(Boolean);
}

async function loadMyExams(language) {
  const apps = asList(await applicationsApi.mine(), "applications");
  const ids = new Map();
  for (const app of apps) {
    let opp = opportunityOf(app);
    let found = examIdsFrom(app, opp);
    if (!found.length && (app.opportunityId || opp)) {
      try {
        opp = asItem(await opportunitiesApi.get(idOf(opp) || String(app.opportunityId)), "opportunity");
        found = examIdsFrom(app, opp);
      } catch {
        // ignore
      }
    }
    found.forEach((examId) => ids.set(examId, opp));
  }
  const exams = await Promise.all([...ids.entries()].map(async ([examId, opp]) => {
    try {
      const exam = asItem(await examsApi.get(examId), "exam") || {};
      let result = null;
      try {
        const r = asItem(await examsApi.result(examId), "result", "submission");
        if (r && (r.score !== undefined || r.submittedAt || r.status)) {
          const total = num(r.totalPoints ?? r.maxScore, 0);
          const earned = num(r.earnedPoints ?? r.score ?? r.totalScore, 0);
          result = {
            score: Math.round(num(r.percentage ?? r.percent, total ? (earned / total) * 100 : earned)),
            correctCount: num(r.correctCount, 0),
            earnedPoints: earned,
            totalPoints: total,
            passed: r.passed,
            submittedAt: r.submittedAt || r.createdAt,
          };
        }
      } catch {
        // no submission yet
      }
      const opensAt = exam.startsAt || exam.availableFrom || exam.scheduledAt;
      const closesAt = exam.endsAt || exam.availableUntil || exam.closesAt;
      const notOpen = opensAt && new Date(opensAt) > new Date();
      return {
        id: idOf(exam) || examId,
        status: result ? "completed" : notOpen ? "scheduled" : "available",
        type: "entranceAssessment",
        title: exam.title || "—",
        subtitle: opp?.title || "",
        date: fmtDate(opensAt || exam.publishedAt, language, true),
        duration: num(exam.durationMinutes, 45),
        unlockDate: fmtDate(opensAt, language),
        questions: (exam.questions || []).length,
        closesOn: fmtDate(closesAt, language),
        attempts: result ? "1 / 1" : "0 / 1",
        submitted: fmtDate(result?.submittedAt, language),
        result,
      };
    } catch {
      return null;
    }
  }));
  return exams.filter(Boolean);
}

const BADGES = {
  available: { label: "availableNow", cls: "bg-teal-100 text-teal-800" },
  scheduled: { label: "scheduledStatus", cls: "bg-sky-100 text-blue-800" },
  completed: { label: "completedUnderEval", cls: "bg-amber-50 text-amber-800" },
};

function Meta({ icon: Icon, children, muted }) {
  return (
    <span className={`flex items-center gap-2 text-sm ${muted ? "text-slate-500" : "text-slate-700"}`}>
      <Icon size={15} />
      {children}
    </span>
  );
}

function ExamCard({ exam, t, result, onViewSubmission }) {
  const taken = Boolean(result);
  const isAvailable = exam.status === "available" && !taken;
  const isScheduled = exam.status === "scheduled";
  const isCompleted = exam.status === "completed" || taken;
  const badge = taken
    ? { label: "completedUnderEval", cls: "bg-amber-50 text-amber-800" }
    : BADGES[exam.status];

  return (
    <article className={`flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-start sm:justify-between ${isAvailable ? "border-s-4 border-s-blue-800" : ""}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-4">
          <span className={`rounded-full px-5 py-1.5 text-sm font-semibold ${badge.cls}`}>{t(badge.label)}</span>
          <span className="text-sm text-slate-500">{t(exam.type)}</span>
          {taken && <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">{t("score")}: {result.score}%</span>}
        </div>

        <h2 className="mt-4 text-lg font-semibold text-slate-900">{exam.title}</h2>
        <p className="mt-3 text-sm text-slate-600">{exam.subtitle}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2">
          {!isCompleted && <Meta icon={Clock} muted={isScheduled}>{exam.date}</Meta>}
          {!isCompleted && (
            <Meta icon={Timer} muted={isScheduled}>
              {t("duration")}: {exam.duration} {t("mins")}
            </Meta>
          )}
          {isAvailable && <Meta icon={CircleHelp}>{exam.questions} {t("questions")}</Meta>}
          {isAvailable && <Meta icon={Clock}>{t("closesOn")}: {exam.closesOn}</Meta>}
          {isAvailable && <Meta icon={CircleHelp}>{t("attempts")}: {exam.attempts}</Meta>}
          {isScheduled && <Meta icon={CircleHelp} muted>{t("windowUnlocks")}</Meta>}
          {exam.status === "completed" && <Meta icon={CheckCheck} muted>{t("submitted")} {exam.submitted}</Meta>}
          {isCompleted && <span className="text-sm text-slate-500">{t("resultsExpected")}</span>}
          {taken && <Meta icon={CheckCheck} muted>{t("correctAnswers")}: {result.correctCount} · {t("earnedPoints")}: {result.earnedPoints} / {result.totalPoints}</Meta>}
        </div>
      </div>

      <div className="shrink-0">
        {isAvailable && (
          <Link to={`/exams/${exam.id}/take`} className="inline-block rounded-lg bg-blue-700 px-10 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-blue-800">
            {t("startExam")}
          </Link>
        )}
        {isScheduled && (
          <button type="button" disabled className="flex cursor-not-allowed items-center gap-3 rounded-xl bg-indigo-50 px-6 py-3 text-sm font-semibold text-slate-500">
            <Lock size={16} />
            {t("availableOn")} {exam.unlockDate}
          </button>
        )}
        {isCompleted && (
          <button type="button" onClick={() => onViewSubmission({ exam, result })} className="flex items-center gap-3 rounded-xl bg-indigo-50 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-indigo-100">
            {t("viewSubmission")}
            <ChevronRight size={16} className="rtl:rotate-180" />
          </button>
        )}
      </div>
    </article>
  );
}

export default function Exams() {
  const { t, language } = useI18n();
  const [submission, setSubmission] = useState(null);
  const { data: exams, loading, error, reload } = useApi(() => loadMyExams(language), [language], { initial: [] });

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold text-slate-900">{t("assignedTests")}</h1>
      <p className="mt-4 text-sm text-slate-600">{t("assignedTestsDesc")}</p>
      <div className="mt-6 space-y-5">
        <ApiState loading={loading} error={error} onRetry={reload} empty={!exams.length} emptyLabel={t("noResults")}>
          {exams.map((exam) => (
            <ExamCard key={exam.id} exam={exam} t={t} result={exam.result} onViewSubmission={setSubmission} />
          ))}
        </ApiState>
      </div>

      <DetailModal open={Boolean(submission)} title={t("submissionDetails")} onClose={() => setSubmission(null)}>
        {submission && (
          <>
            <p className="text-base font-semibold text-slate-900">{submission.exam.title}</p>
            <p className="text-sm text-slate-500">{submission.exam.subtitle}</p>
            {submission.result ? (
              <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <span><strong className="text-slate-800">{t("score")}:</strong> {submission.result.score}%</span>
                <span><strong className="text-slate-800">{t("results")}:</strong> {submission.result.passed ? t("passed") : t("failed")}</span>
                <span><strong className="text-slate-800">{t("correctAnswers")}:</strong> {submission.result.correctCount} / {submission.exam.questions}</span>
                <span><strong className="text-slate-800">{t("earnedPoints")}:</strong> {submission.result.earnedPoints} / {submission.result.totalPoints}</span>
                <span><strong className="text-slate-800">{t("attempts")}:</strong> {t("attemptUsed")} (1 / 1)</span>
                <span><strong className="text-slate-800">{t("submitted")}:</strong> {new Date(submission.result.submittedAt).toLocaleString()}</span>
                <span className="sm:col-span-2"><strong className="text-slate-800">{t("resultsExpected")}</strong></span>
              </div>
            ) : (
              <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <span><strong className="text-slate-800">{t("submitted")}:</strong> {submission.exam.submitted}</span>
                <span><strong className="text-slate-800">{t("results")}:</strong> {t("completedUnderEval")}</span>
                <span className="sm:col-span-2"><strong className="text-slate-800">{t("resultsExpected")}</strong></span>
              </div>
            )}
          </>
        )}
      </DetailModal>
    </div>
  );
}
