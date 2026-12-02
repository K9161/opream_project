import { useState } from "react";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { useI18n } from "../useI18n";
import { studentsApi, asItem, asList, useApi } from "../api";
import { idOf, num } from "../api/format";

// Shapes one validated row into what POST /api/students/import expects.
function toImportRow(value) {
  const [firstName, ...rest] = String(value.nameEn || "").trim().split(/\s+/);
  return {
    universityId: value.universityId,
    nationalId: value.nationalId,
    academicEmail: value.email,
    firstName,
    lastName: rest.join(" "),
    nameAr: value.nameAr,
    mobile: value.mobile,
    department: value.department,
    level: value.level,
    gpa: value.gpa,
    track: value.track || value.department,
  };
}
import { validateStudent, downloadText } from "../data/validation";

const text = {
  en: {
    title: "Bulk Import Students", subtitle: "Upload a CSV or XLSX file, review errors, then confirm.",
    step1: "Source Upload", step2: "Data Validation & Parsing", step3: "Commit to Database",
    template: "Download template", choose: "Choose file", drop: "or drop a file here",
    fileTypes: "CSV, XLSX or XLSX · max 5 MB · max 2,000 rows",
    fileTooLarge: "The import file must be 5 MB or smaller.",
    tooManyRows: "The file contains more than 2,000 rows.",
    badFile: "Could not read this file. Use the template above.",
    noRows: "No data rows were found in the file.",
    preview: "Preview", rows: "rows", valid: "valid", invalid: "invalid",
    errorReport: "Download error report", next: "Next", back: "Back",
    row: "Row", status: "Status", errors: "Errors",
    mode: "Import mode", create: "Create new students", upsert: "Update existing by University ID",
    confirmImport: "Confirm import", done: "Import complete",
    imported: "imported", updated: "updated", skipped: "skipped",
    studentsPage: "Back to student list", importAnother: "Import another file",
    note: "Only valid rows are written. Invalid rows are listed in the error report.",
  },
  ar: {
    title: "استيراد الطلاب جماعيًا", subtitle: "ارفع ملف CSV أو XLSX، راجع الأخطاء، ثم أكّد.",
    step1: "رفع المصدر", step2: "التحقق والتحليل", step3: "الإرسال للقاعدة",
    template: "تحميل القالب", choose: "اختر ملفًا", drop: "أو اسحب ملفًا هنا",
    fileTypes: "CSV أو XLSX · الحد الأقصى 5 ميجابايت · 2,000 صف",
    fileTooLarge: "يجب ألا يتجاوز الملف 5 ميجابايت.",
    tooManyRows: "الملف يحتوي على أكثر من 2,000 صف.",
    badFile: "تعذرت قراءة الملف. استخدم القالب أعلاه.",
    noRows: "لم يتم العثور على صفوف بيانات في الملف.",
    preview: "المعاينة", rows: "صف", valid: "صالح", invalid: "غير صالح",
    errorReport: "تحميل تقرير الأخطاء", next: "التالي", back: "رجوع",
    row: "الصف", status: "الحالة", errors: "الأخطاء",
    mode: "وضع الاستيراد", create: "إنشاء طلاب جدد", upsert: "تحديث الموجود بالرقم الجامعي",
    confirmImport: "تأكيد الاستيراد", done: "اكتمل الاستيراد",
    imported: "تم إنشاؤه", updated: "تم تحديثه", skipped: "تم تخطيه",
    studentsPage: "العودة لقائمة الطلاب", importAnother: "استيراد ملف آخر",
    note: "تُكتب الصفوف الصالحة فقط. الصفوف غير الصالحة موجودة في تقرير الأخطاء.",
  },
};

const TEMPLATE_HEADERS = ["nameAr", "nameEn", "nationalId", "universityId", "email", "mobile", "department", "level", "gpa", "season"];
const TEMPLATE_EXAMPLE = ["أحمد العتيبي", "Ahmed Al-Otaibi", "10000000000001", "20230001", "student@uni.edu.sa", "01123456789", "Computer Science", "4", "3.75", "Summer 2026"];

const ALIASES = {
  nameAr: ["nameAr", "full name (arabic)", "الاسم العربي", "الاسم بالعربية"],
  nameEn: ["nameEn", "full name (english)", "الاسم الانجليزي", "name"],
  nationalId: ["nationalId", "national id", "الرقم القومي", "رقم الهوية"],
  universityId: ["universityId", "university id", "الرقم الجامعي"],
  email: ["email", "academic email", "البريد الأكاديمي"],
  mobile: ["mobile", "phone", "رقم الهاتف"],
  department: ["department", "القسم"],
  level: ["level", "المستوى"],
  gpa: ["gpa", "المعدل"],
  season: ["season", "الموسم"],
};

function normalizeHeaders(headers) {
  return headers.map((header) => {
    const key = String(header || "").trim().toLowerCase();
    const found = Object.entries(ALIASES).find(([, names]) => names.some((name) => name.toLowerCase() === key));
    return found ? found[0] : String(header || "").trim();
  });
}

function readCsv(text) {
  const lines = String(text).trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = normalizeHeaders(lines[0].split(","));
  return lines.slice(1).map((line) => Object.fromEntries(headers.map((header, index) => [header, (line.split(",")[index] || "").trim()])));
}

function readWorkbook(data) {
  const workbook = XLSX.read(data, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (matrix.length < 2) return [];
  const headers = normalizeHeaders(matrix[0]);
  return matrix.slice(1).map((row) => Object.fromEntries(headers.map((header, index) => [header, String(row[index] ?? "").trim()])));
}

function StepLine({ number, label, active, done }) {
  return (
    <div className={`flex flex-1 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${active ? "bg-blue-700 text-white" : done ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-500"}`}>
      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${active ? "bg-white text-blue-700" : "bg-white/70"}`}>{done ? "✓" : number}</span>
      {label}
    </div>
  );
}

export default function ImportStudents() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [step, setStep] = useState(1);
  const [rows, setRows] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("create");
  const [summary, setSummary] = useState(null);
  const [importing, setImporting] = useState(false);
  // Existing students are used to detect duplicates before sending the file.
  const { data: existingStudents } = useApi(async () => asList(await studentsApi.list(), "students").map((st) => ({
    id: idOf(st),
    universityId: st.universityId,
    nationalId: st.nationalId,
    email: st.academicEmail || st.email,
  })), [], { initial: [] });

  const validCount = rows.filter((row) => Object.keys(row.errors).length === 0).length;
  const invalidCount = rows.length - validCount;

  function validateAll(raw, nextMode) {
    const students = existingStudents || [];
    return raw.map((row, index) => {
      const existing = students.find((item) => String(item.universityId) === String(row.universityId));
      const ignoreId = nextMode === "upsert" && existing ? existing.id : null;
      const { errors, value } = validateStudent(row, students, { mode: nextMode, ignoreId });
      return { number: index + 1, raw: row, value, errors, existingId: existing?.id || null };
    });
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setRows(validateAll(rawRows, nextMode));
  }

  async function handleFile(file) {
    setMessage("");
    setSummary(null);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage(t.fileTooLarge);
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const raw = /\.csv$/i.test(file.name)
        ? readCsv(new TextDecoder().decode(buffer))
        : readWorkbook(buffer);
      if (raw.length === 0) {
        setMessage(t.noRows);
        return;
      }
      if (raw.length > 2000) {
        setMessage(t.tooManyRows);
        return;
      }
      setRawRows(raw);
      setRows(validateAll(raw, mode));
      setFileName(file.name);
      setStep(2);
    } catch {
      setMessage(t.badFile);
    }
  }

  function downloadTemplate() {
    downloadText("students-template.csv", [TEMPLATE_HEADERS.join(","), TEMPLATE_EXAMPLE.join(",")].join("\n"));
  }

  function downloadErrors() {
    const lines = rows.filter((row) => Object.keys(row.errors).length).map((row) => `"${row.number}","${row.raw.universityId || ""}","${Object.values(row.errors).join("; ").replace(/"/g, '""')}"`);
    downloadText("students-import-errors.csv", ["row,universityId,errors", ...lines].join("\n"));
  }

  async function confirmImport() {
    const valid = rows.filter((row) => Object.keys(row.errors).length === 0);
    const skippedLocal = rows.length - valid.length;
    setImporting(true);
    setMessage("");
    try {
      const response = asItem(await studentsApi.import(valid.map((row) => toImportRow(row.value)), { dryRun: false, createLogins: true }), "summary", "result") || {};
      const serverErrors = asList(response.errors || response.failed || []);
      setSummary({
        imported: num(response.created ?? response.imported ?? response.inserted, valid.length - serverErrors.length),
        updated: num(response.updated, 0),
        skipped: skippedLocal + num(response.skipped, serverErrors.length),
      });
      setStep(3);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <StepLine key={1} number={1} label={t.step1} active={step === 1} done={step > 1} />
        <StepLine key={2} number={2} label={t.step2} active={step === 2} done={step > 2} />
        <StepLine key={3} number={3} label={t.step3} active={step === 3} done={false} />
      </div>

      {step === 1 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">{t.fileTypes}</p>
            <button type="button" onClick={downloadTemplate} className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"><Download size={14} />{t.template}</button>
          </div>
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-6 py-12 text-center hover:border-blue-400">
            <FileSpreadsheet size={40} className="text-blue-700" />
            <span className="text-sm font-semibold text-slate-800">{t.choose}</span>
            <span className="text-xs text-slate-500">{t.drop}</span>
            <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(event) => handleFile(event.target.files?.[0])} />
          </label>
          {message && <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 px-4 py-3 text-xs text-rose-700"><AlertTriangle size={14} />{message}</p>}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <div className="text-xs text-slate-600"><strong className="text-slate-900">{fileName}</strong> · {rows.length} {t.rows} · <span className="text-teal-700">{validCount} {t.valid}</span> · <span className="text-rose-700">{invalidCount} {t.invalid}</span></div>
            <button type="button" onClick={downloadErrors} disabled={invalidCount === 0} className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"><Download size={14} />{t.errorReport}</button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[900px] text-start text-xs">
              <thead className="bg-slate-50 text-slate-500"><tr>{[t.row, t.nameEn, t.nationalId, t.universityId, t.email, t.status, t.errors].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.number} className={`border-t border-slate-100 ${Object.keys(row.errors).length ? "bg-rose-50/40" : ""}`}>
                    <td className="px-4 py-3 text-slate-500">{row.number}</td>
                    <td className="px-4 py-3 text-slate-700">{row.value.nameEn || row.raw.nameEn || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{row.value.nationalId || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{row.value.universityId || "—"}</td>
                    <td className="px-4 py-3 text-slate-500">{row.value.email || "—"}</td>
                    <td className="px-4 py-3">{Object.keys(row.errors).length ? <span className="rounded bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-700">{t.invalid}</span> : <span className="flex items-center gap-1 text-teal-700"><CheckCircle2 size={14} />{t.valid}</span>}</td>
                    <td className="px-4 py-3 text-[11px] text-rose-700">{Object.values(row.errors).join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">{t.note}</p>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setStep(1)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.back}</button>
            <button type="button" onClick={confirmImport} disabled={validCount === 0 || importing} className="rounded-lg bg-blue-700 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{t.confirmImport}</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mx-auto max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <CheckCircle2 size={48} className="mx-auto text-teal-600" />
          <h2 className="text-lg font-bold text-slate-900">{t.done}</h2>
          <div className="grid gap-2 text-sm text-slate-600">
            <span>{t.imported}: <strong className="text-teal-700">{summary?.imported || 0}</strong></span>
            <span>{t.updated}: <strong className="text-blue-700">{summary?.updated || 0}</strong></span>
            <span>{t.skipped}: <strong className="text-rose-700">{summary?.skipped || 0}</strong></span>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/students" className="rounded-lg bg-blue-700 px-6 py-2.5 text-xs font-semibold text-white no-underline hover:bg-blue-800">{t.studentsPage}</Link>
            <button type="button" onClick={() => { setRows([]); setStep(1); setSummary(null); }} className="rounded-lg border border-slate-200 px-6 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.importAnother}</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-700 shadow-sm">
          <span className="font-semibold">{t.mode}:</span>
          <select value={mode} onChange={(event) => changeMode(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500">
            <option value="create">{t.create}</option>
            <option value="upsert">{t.upsert}</option>
          </select>
        </label>
      )}

      {step === 1 && <p className="flex items-center gap-2 text-xs text-slate-500"><Upload size={14} />{t.fileTypes}</p>}
    </section>
  );
}
