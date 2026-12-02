import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { useI18n } from "../useI18n";

// Shared loading / error / empty states for API-backed pages.
export function Loading({ label }) {
  const { language } = useI18n();
  return (
    <div role="status" className="flex items-center justify-center gap-2 rounded-xl bg-white p-10 text-sm text-slate-500">
      <Loader2 size={18} className="animate-spin text-blue-700" />
      {label || (language === "ar" ? "جارٍ التحميل..." : "Loading...")}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  const { language } = useI18n();
  if (!message) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <AlertCircle size={17} className="shrink-0" />
      <span className="flex-1">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100">
          <RefreshCw size={13} /> {language === "ar" ? "إعادة المحاولة" : "Retry"}
        </button>
      )}
    </div>
  );
}

export function Empty({ label }) {
  const { language } = useI18n();
  return (
    <div className="rounded-xl bg-white p-10 text-center text-sm text-slate-500">
      {label || (language === "ar" ? "لا توجد بيانات بعد." : "Nothing here yet.")}
    </div>
  );
}

// Renders loading / error first, otherwise the children.
export default function ApiState({ loading, error, onRetry, empty, emptyLabel, children }) {
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={onRetry} />;
  if (empty) return <Empty label={emptyLabel} />;
  return children;
}
