import { demoName } from "./demoNames";
import { CATALOG_DEPARTMENTS } from "../utils/importRules";

export const DEMO_FILE = { name: "CS_Cohort_Fall2024_Batch1.xlsx", size: "1.4 MB", time: "10:42 AM", demo: true };

const row = (studentId, name, email, department, gpa) => ({ key: "", studentId, name, email, department, gpa, ignored: false });

const FIRST_PAGE = [
  row("STD-441029", "Kareem Al-Sayed", "k.sayed@student.ksu.edu.sa", "Computer Science", "3.82"),
  row("STD-441030", "Sarah Al-Otaibi", "s.otaibi@student.ksu.edu.sa", "Information Systems", "2.10"),
  row("STD-441031", "Khalid Al-Zahrani", "k.zahrani@student.ksu.edu.sa", "Software Engineering", "3.45"),
  row("STD-441029", "Nouf Al-Harbi", "n.harbi@student.ksu.edu.sa", "Computer Science", "3.60"),
  row("STD-441033", "Fahad Al-Qasim", "f.qasim@student.ksu.edu.sa", "Artificial Intelligence", "3.94"),
  row("STD-441034", "Reem Al-Mousa", "r.mousa@student.ksu.edu.sa", "CYB-01", "3.15"),
  row("STD-441035", "Yousef Al-Dosari", "y.dosari@student.ksu.edu.sa", "Software Engineering", "3.71"),
];

// API: استبدل هذه الدفعة التجريبية بنتيجة تحليل الملف من endpoint الاستيراد.
// 148 rows with 6 problems: 3 low GPAs, 2 duplicate IDs and 1 unknown major.
export function buildDemoBatch() {
  const rest = Array.from({ length: 141 }, (_, i) => {
    const name = demoName(i + 2);
    const id = i === 60 ? "STD-441031" : `STD-${441036 + i}`;
    const gpa = i === 30 || i === 95 ? "2.25" : (2.6 + ((i * 7) % 23) / 10).toFixed(2);
    return row(id, name, `s${441036 + i}@student.ksu.edu.sa`, CATALOG_DEPARTMENTS[i % CATALOG_DEPARTMENTS.length], gpa);
  });
  return [...FIRST_PAGE, ...rest].map((item, index) => ({ ...item, key: `demo-${index}` }));
}
