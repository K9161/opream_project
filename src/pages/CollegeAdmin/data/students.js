import { demoName } from "./demoNames";

export const SEASON = "Summer 2026";
export const DEPARTMENTS = ["Computer Science", "Information Systems", "Software Engineering", "Cybersecurity"];
export const LEVELS = ["7", "8"];
export const ELIGIBILITY = ["Eligible", "Not Eligible", "In review"];
export const PLACEMENT = ["Placed", "In progress", "Not placed"];
export const ARCHIVED_COUNT = 24;

const student = (id, name, department, level, eligibility, placement, pending = false) => ({
  id, name, email: `${id}@stu.ksu.edu.sa`, department, level, season: SEASON, eligibility, placement, pending,
});

// The six rows of the design.
const FIRST_PAGE = [
  student("20221045", "Ahmed Al-Otaibi", "Computer Science", "8", "Eligible", "Placed"),
  student("20221108", "Sarah Al-Zahrani", "Information Systems", "8", "Eligible", "In progress"),
  student("20221076", "Khalid Al-Harbi", "Software Engineering", "7", "Not Eligible", "Not placed"),
  student("20221099", "Noura Al-Qahtani", "Computer Science", "8", "Eligible", "Placed"),
  student("20221034", "Mohammed Al-Dosari", "Cybersecurity", "8", "In review", "Not placed"),
  student("20221124", "Reem Al-Ghamdi", "Information Systems", "8", "Eligible", "Not placed", true),
];

// API: استبدل هذه البيانات التجريبية بـ GET الطلاب مع pagination/search/filters من الخادم.
// Filler rows bring the totals to the design's 1,482 students / 1,240 eligible / 96 pending / 618 placed.
export function buildDemoStudents() {
  const count = 1476;
  const rest = Array.from({ length: count }, (_, i) => {
    const k = (i * 7) % count; // a permutation, so the statuses are spread across pages
    const eligibility = k < 1236 ? "Eligible" : k < 1331 ? "In review" : "Not Eligible";
    const placement = k < 616 ? "Placed" : k < 900 ? "In progress" : "Not placed";
    return student(String(20230001 + i), demoName(i + 6), DEPARTMENTS[i % DEPARTMENTS.length], i % 3 ? "8" : "7", eligibility, placement);
  });
  return [...FIRST_PAGE, ...rest];
}
