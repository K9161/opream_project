import { useI18n } from "../../../i18n";
import ar from "./ar";

// English text is the key; ar.js holds the Arabic text. Use {name} placeholders for values.
export function useT() {
  const { language, setLanguage } = useI18n();

  function t(text, values = {}) {
    const template = language === "ar" ? (ar[text] ?? text) : text;
    return Object.entries(values).reduce(
      (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
      String(template ?? "")
    );
  }

  return { t, language, setLanguage };
}
