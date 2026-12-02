import { demoName } from "./demoNames";

export const COHORT = "Fall 2024-2025";
export const PASS_SCORE = 60;
export const PASS_ATTENDANCE = 75;
export const TRAINING_DAYS = 50;
export const MAJORS = ["Computer Science", "Software Engineering", "Information Systems", "Artificial Intelligence"];

export const passed = (row) => row.score >= PASS_SCORE && attendance(row) >= PASS_ATTENDANCE;
export const attendance = (row) => Math.round((row.days / TRAINING_DAYS) * 100);

export function grade(score) {
  if (score >= 94) return "A+ Distinction";
  if (score >= 90) return "A Grade";
  if (score >= 87) return "B+ Very Good";
  if (score >= 80) return "B Grade";
  if (score >= 70) return "C Grade";
  return score >= PASS_SCORE ? "D Grade" : "< 60.0 Min Benchmark";
}

const HOSTS = [["Apex Cloud Solutions", "Riyadh HQ • Cloud Infrastructure"], ["Elm Company", "Digital Security • Big Data"], ["STC Solutions", "Applied Machine Learning Dept"]];
const row = (id, name, major, company, unit, score, days) => ({ id, name, major, company, unit, score, days });

// The five rows of the design.
const FIRST_PAGE = [
  row("STD-441029", "Kareem Al-Sayed", "Software Engineering", "Apex Cloud Solutions", "Riyadh HQ • Cloud Infrastructure", 94.5, 49),
  row("STD-439201", "Sarah Al-Otaibi", "Computer Science", "Elm Company", "Digital Security • Big Data", 91.0, 47),
  row("STD-440192", "Noura Al-Shehri", "Artificial Intelligence", "STC Solutions", "Applied Machine Learning Dept", 88.2, 46),
  row("STD-440810", "Faris Al-Ghamdi", "Information Systems", "Elm Company", "Enterprise ERP Solutions", 52.0, 32),
  row("STD-438991", "Ziyad Al-Fahad", "Software Engineering", "Apex Cloud Solutions", "DevOps • Pipeline Engineering", 86.0, 45),
];

// API: استبدل هذه البيانات التجريبية بـ GET نتائج الدفعة؛ حالة النجاح والرسوب يجب أن يحسمها الخادم.
// Filler rows bring the cohort to the design's 52 students, 48 passes and 87.8 average.
export function buildDemoResults() {
  const failing = [[55, 41], [48.5, 39], [64, 35]];
  const rest = Array.from({ length: 47 }, (_, i) => {
    const [company, unit] = HOSTS[i % HOSTS.length];
    const [score, days] = i >= 44 ? failing[i - 44] : [90.6 + (i % 2 ? -1 : 1) * ((Math.floor(i / 2) % 9) + 0.2), 42 + (i % 8)];
    return row(`STD-${442001 + i}`, demoName(i + 3), MAJORS[i % MAJORS.length], company, unit, Math.round(score * 10) / 10, days);
  });
  return [...FIRST_PAGE, ...rest];
}
