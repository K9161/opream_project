// Small helpers that turn backend documents into display values.
// Field names are read defensively because several shapes are accepted (populated refs, plain ids, etc.).

export { idOf } from "./client";

export function fmtDate(value, language = "en", withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const options = { year: "numeric", month: "short", day: "numeric" };
  if (withTime) Object.assign(options, { hour: "2-digit", minute: "2-digit" });
  return date.toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", options);
}

export function fmtTime(value, language = "en") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleTimeString(language === "ar" ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(value, language = "en") {
  if (!value) return "";
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return "";
  const minutes = Math.round(diff / 60000);
  const rtf = new Intl.RelativeTimeFormat(language === "ar" ? "ar" : "en", { numeric: "auto" });
  if (Math.abs(minutes) < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(-hours, "hour");
  return rtf.format(-Math.round(hours / 24), "day");
}

export function personName(person, fallback = "—") {
  if (!person) return fallback;
  if (typeof person === "string") return person;
  const full = [person.firstName, person.lastName].filter(Boolean).join(" ");
  return person.name || person.fullName || full || person.username || person.email || person.academicEmail || fallback;
}

export function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// Returns a nested reference's display name (e.g. opportunity.company.name or a plain string).
export function refName(ref, fallback = "—") {
  if (!ref) return fallback;
  if (typeof ref === "string") return ref;
  return ref.name || ref.title || personName(ref, fallback);
}

export function companyOf(item) {
  return item?.company || item?.companyId || item?.opportunity?.company || item?.opportunityId?.companyId || null;
}

export function opportunityOf(item) {
  const opp = item?.opportunity || item?.opportunityId;
  return opp && typeof opp === "object" ? opp : null;
}

export function studentOf(item) {
  const student = item?.student || item?.studentId || item?.user;
  return student && typeof student === "object" ? student : null;
}

export function statusText(status) {
  if (!status) return "—";
  return String(status)
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function statusKey(status) {
  return String(status || "").toLowerCase().replace(/[\s-]+/g, "_");
}

export function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function role(user) {
  return statusKey(user?.role || user?.user?.role || user?.type || "");
}

// Maps an application status to the 6-step pipeline shown on the profile / applications pages.
export function applicationStep(status) {
  const s = statusKey(status);
  if (/(active|placed|in_training|completed)/.test(s)) return 6;
  if (/(offer|accepted|approval|approved|admitted)/.test(s)) return 5;
  if (/(interview|result|shortlist)/.test(s)) return 4;
  if (/(exam|test|assessment)/.test(s)) return 3;
  if (/(screen|review)/.test(s)) return 2;
  return 1;
}

export function applicationTitle(app) {
  const opp = opportunityOf(app);
  return app?.title || opp?.title || refName(app?.opportunityId, "Internship");
}
