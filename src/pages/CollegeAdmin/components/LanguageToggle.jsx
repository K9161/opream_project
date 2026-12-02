import { useT } from "../i18n/useT";

export default function LanguageToggle() {
  const { t, language, setLanguage } = useT();
  return (
    <div role="group" aria-label={t("Language")} className="flex rounded-2xl border border-ca-line bg-ca-lav p-1">
      {[["en", "EN"], ["ar", "العربية"]].map(([code, label]) => (
        <button key={code} type="button" aria-pressed={language === code} onClick={() => setLanguage(code)} className={`rounded-xl px-3.5 py-1.5 text-[14px] ${language === code ? "bg-white font-semibold text-ca-navy shadow-sm" : "text-ca-ink hover:text-ca-navy"}`}>{label}</button>
      ))}
    </div>
  );
}
