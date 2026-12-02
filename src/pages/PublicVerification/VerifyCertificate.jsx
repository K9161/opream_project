import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, Building2, CalendarDays, CircleCheck, CircleX, CodeXml, Download, Fingerprint, GraduationCap, KeyRound, Landmark, LockKeyhole, QrCode, ScanSearch, Shield, ShieldCheck, Signature, UserRound } from "lucide-react";
import { Badge, Button } from "../CollegeAdmin/components/ui";
import LanguageToggle from "../CollegeAdmin/components/LanguageToggle";
import { useT } from "../CollegeAdmin/i18n/useT";
import { findCertificate, normalizeNumber } from "./certificates";

function Detail({ label, icon: Icon, value, note, noteClass = "text-[#444b5d]" }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-semibold tracking-wide text-ca-muted uppercase">{label}</dt>
      <dd><p className="flex items-center gap-2 text-[16px] font-semibold"><Icon size={17} className="shrink-0 text-ca-navy" aria-hidden="true" /><span className="min-w-0 break-words">{value}</span></p>{note && <p className={`text-[12px] ${noteClass}`}>{note}</p>}</dd>
    </div>
  );
}

function Result({ certificate }) {
  const { t } = useT();
  return (
    <section aria-label={t("Valid Certificate")} className="rounded-xl bg-ca-lav p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-ca-mint text-ca-teal"><CircleCheck size={29} aria-hidden="true" /></span>
        <div className="min-w-48 flex-1"><h2 className="flex flex-wrap items-center gap-2 text-[24px] font-semibold">{t("Valid Certificate")}<Badge tone="mint" dot>{t("Active Registry")}</Badge></h2><p className="text-[14px] text-[#444b5d]">{t("Validated against National Cooperative Training Ledger")}</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-[12px] font-semibold text-ca-navy"><ShieldCheck size={15} aria-hidden="true" />{t("SHA-256 Hash Verified & Tamper-Proof")}</span>
      </div>
      <p className="mt-4"><Badge tone="blue" square>{t("DEMO DATA · For visual demonstration only")}</Badge></p>
      <dl className="mt-4 grid gap-6 rounded-lg bg-white p-6 sm:grid-cols-2">
        <Detail label={t("Candidate Name")} icon={UserRound} value={certificate.name} />
        <Detail label={t("Academic Training Track")} icon={CodeXml} value={t(certificate.track)} />
        <Detail label={t("Sponsoring Company & Classification")} icon={Building2} value={certificate.company} note={t(certificate.tier)} noteClass="text-ca-teal" />
        <Detail label={t("Certificate Registry ID & Issuance")} icon={Fingerprint} value={<bdi dir="ltr" className="text-ca-navy">{certificate.number}</bdi>} note={t("Issued: {date}", { date: certificate.issued })} />
        <Detail label={t("Training Duration & Workload")} icon={CalendarDays} value={<bdi dir="ltr">{certificate.period}</bdi>} note={t("{weeks} Weeks Full-Time ({hours} Practicum Hours)", certificate)} />
        <Detail label={t("Institutional Status")} icon={GraduationCap} value={t("Completed & Accredited")} note={t("{ects} ECTS Credits Awarded", certificate)} noteClass="font-semibold text-ca-teal" />
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-ca-lav2 px-4 py-2.5 text-[12px]"><Shield size={15} className="text-ca-navy" aria-hidden="true" /><b>{t("Cryptographic Proof:")}</b><code dir="ltr" className="min-w-0 flex-1 break-all text-ca-muted">{certificate.hash}</code><span className="font-medium text-ca-teal">{t("Immutable Timestamped")}</span></div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
        {/* API: اعرض هنا QR حقيقي يحمل رابط التحقق عند توفره من الخادم. */}
        <div className="flex items-center gap-3 rounded-lg bg-white p-3"><QrCode size={60} strokeWidth={1.4} aria-hidden="true" /><div className="text-[12px]"><p className="text-[13px] font-semibold">{t("Digital Validation Token")}</p><p className="text-ca-muted">{t("QR placeholder, not scannable yet")}</p></div></div>
        <div className="flex items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#dbe0f2] text-ca-navy"><Signature size={22} aria-hidden="true" /></span><div className="text-[12px]"><p className="text-[14px] font-semibold">{certificate.signer}</p><p>{t("Dean of Academic Affairs & Accreditation")}</p><p className="text-ca-muted italic">{t("Office of Higher Learning Governance")}</p></div></div>
        <Button variant="soft" icon={Download} onClick={() => window.print()} className="print:hidden">{t("Print / Save as PDF")}</Button>
      </div>
      <p className="mt-5 text-[12px] text-ca-muted">{t("Timestamp: {time}", { time: certificate.timestamp })}</p>
    </section>
  );
}

function VerifyForm({ initial }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [value, setValue] = useState(initial);
  function submit(event) {
    event.preventDefault();
    const number = normalizeNumber(value);
    if (number) navigate(`/verify-certificate/${encodeURIComponent(number)}`);
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-2xl print:hidden">
      <label htmlFor="certificate-number" className="mb-2 block text-[14px] font-semibold">{t("Certificate Credential Number")}</label>
      <div className="flex flex-wrap gap-3">
        <div className="flex min-w-52 flex-1 items-center gap-3 rounded-md bg-ca-lav px-4 focus-within:ring-2 focus-within:ring-blue-300"><KeyRound size={18} className="shrink-0 text-ca-muted" aria-hidden="true" /><input id="certificate-number" dir="ltr" maxLength={40} required value={value} onChange={(e) => setValue(e.target.value)} placeholder="OPR-2024-CS-8891" className="h-12 w-full min-w-0 bg-transparent tracking-wide outline-none" /></div>
        <Button variant="navy" type="submit" icon={ScanSearch} className="h-12 px-7">{t("Verify")}</Button>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#444b5d]"><LockKeyhole size={13} className="shrink-0 text-ca-teal" aria-hidden="true" />{t("Institutional GPA and private identification metrics are restricted from public disclosure.")}</p>
    </form>
  );
}

export default function VerifyCertificate() {
  const { t } = useT();
  const { number = "" } = useParams();
  const certificate = findCertificate(number);

  return (
    <div className="min-h-screen bg-[#f9f9ff] px-4 py-10 text-ca-ink">
      <main className="mx-auto max-w-5xl rounded-xl bg-white p-5 shadow-xl sm:p-10">
        <div className="flex justify-end print:hidden"><LanguageToggle /></div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-5"><span className="flex h-14 w-14 items-center justify-center rounded-xl bg-ca-lav text-ca-navy"><Landmark size={27} aria-hidden="true" /></span><span className="h-8 w-px bg-ca-line" /><span className="flex h-14 w-14 items-center justify-center rounded-xl bg-ca-navy text-white"><BadgeCheck size={29} aria-hidden="true" /></span></div>
          <p className="mt-4 text-[12px] font-semibold tracking-widest text-ca-teal uppercase">{t("Council for Higher Academic Accreditation")}</p>
          <h1 className="text-[32px] leading-tight font-bold">{t("Verify Internship Certificate")}</h1>
          <p className="mx-auto mt-1 max-w-lg text-[14px] text-[#444b5d]">{t("Official public verification gate for accredited university cooperative training certificates.")}</p>
        </div>
        <VerifyForm key={number} initial={number} />
        <div className="mt-8" aria-live="polite">
          {certificate && <Result certificate={certificate} />}
          {number && !certificate && <div className="rounded-xl bg-ca-rose p-8 text-center"><CircleX size={32} className="mx-auto text-ca-red" aria-hidden="true" /><h2 className="mt-2 text-[20px] font-semibold text-ca-red">{t("Certificate not found")}</h2><p className="text-[14px]">{t("No certificate matches {number}. Check the number and try again.", { number: normalizeNumber(number) })}</p></div>}
        </div>
        <p className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ca-muted"><span className="flex items-center gap-1.5"><Shield size={13} aria-hidden="true" />{t("Higher Education Public Record Compliance Directive (ISO 27001)")}</span><span>{t("Opream Academic Trust Network")}</span></p>
      </main>
    </div>
  );
}
