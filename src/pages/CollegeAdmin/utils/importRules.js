export const IMPORT_HEADERS = ["student_id", "name", "email", "department", "gpa"];
export const CATALOG_DEPARTMENTS = [
  "Computer Science", "Software Engineering", "Information Systems", "Artificial Intelligence", "Cybersecurity",
];
export const MIN_GPA = 2.5;
export const MAX_GPA = 5;

// Adds { error: { type, text, values } | null } to each row. Ignored rows are left out of the duplicate check.
// API: هذا تحقق أولي في المتصفح فقط؛ يجب أن يعيد الخادم نفس التحقق قبل الحفظ.
export function validateRows(rows) {
  const firstRowById = new Map();
  return rows.map((row, index) => {
    if (row.ignored) return { ...row, error: null };
    const gpa = Number(row.gpa);
    const id = row.studentId.trim().toUpperCase();
    let error = null;

    if (!id || !row.name.trim()) error = { type: "missing", text: "Student ID and name are required" };
    else if (firstRowById.has(id)) error = { type: "duplicate", text: "Duplicate Student ID detected (conflicts with Row {row})", values: { row: firstRowById.get(id) } };
    else if (!/^\S+@\S+\.\S+$/.test(row.email)) error = { type: "email", text: "Academic email is not valid" };
    else if (!CATALOG_DEPARTMENTS.includes(row.department)) error = { type: "department", text: "Invalid Major code: {code} (Not in Academic Catalog)", values: { code: row.department || "—" } };
    else if (row.gpa === "" || !Number.isFinite(gpa) || gpa < 0 || gpa > MAX_GPA) error = { type: "gpa", text: "GPA must be a number from 0 to {max}", values: { max: MAX_GPA } };
    else if (gpa < MIN_GPA) error = { type: "lowGpa", text: "GPA below minimum threshold ({min} required)", values: { min: MIN_GPA.toFixed(2) } };

    if (id && !firstRowById.has(id)) firstRowById.set(id, index + 1);
    return { ...row, error };
  });
}

// Returns { rows } or { error } for the cells of an uploaded CSV file.
export function rowsFromCells(cells) {
  if (cells.length < 2) return { error: "The file has no student rows." };
  const header = cells[0].map((name) => name.toLowerCase().replace(/\s+/g, "_"));
  if (IMPORT_HEADERS.some((name) => !header.includes(name))) return { error: "The file columns do not match the template." };
  const at = (row, name) => row[header.indexOf(name)] || "";
  return {
    rows: cells.slice(1).map((row, index) => ({
      key: `row-${index}`, studentId: at(row, "student_id"), name: at(row, "name"),
      email: at(row, "email"), department: at(row, "department"), gpa: at(row, "gpa"), ignored: false,
    })),
  };
}
