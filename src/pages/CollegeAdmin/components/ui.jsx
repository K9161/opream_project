import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useT } from "../i18n/useT";

const BUTTON_STYLES = {
  navy: "bg-ca-navy text-white hover:bg-[#001f70]",
  blue: "bg-ca-blue text-white hover:bg-[#004a9f]",
  teal: "bg-ca-teal text-white hover:bg-[#00544d]",
  mint: "bg-ca-mint text-ca-teal hover:brightness-95",
  soft: "bg-ca-lav2 text-ca-ink hover:brightness-97",
  pale: "bg-ca-lav text-ca-ink hover:bg-ca-lav2",
  white: "border border-ca-line bg-white text-ca-ink hover:bg-ca-lav",
  suspend: "bg-ca-lav2 text-ca-amber hover:brightness-97",
  amber: "bg-ca-amber text-white hover:brightness-90",
  danger: "bg-ca-rose text-ca-red hover:brightness-97",
  dangerSolid: "bg-ca-red text-white hover:brightness-90",
  dangerGhost: "bg-white text-ca-red hover:bg-ca-rose",
};

export function Button({ variant = "white", icon: Icon, small = false, className = "", children, ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${small ? "px-2.5 py-1.5 text-[12px] whitespace-nowrap" : "px-4 py-2 text-[14px]"} ${BUTTON_STYLES[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={small ? 14 : 16} className="shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

const BADGE_STYLES = {
  green: "bg-ca-mint-soft text-[#00695c]",
  mint: "bg-ca-mint text-ca-teal",
  mintSoft: "bg-[#d3f8f3] text-ca-teal",
  blue: "bg-[#e6f0ff] text-ca-blue",
  lav: "bg-ca-lav2 text-ca-navy",
  grey: "bg-ca-lav2 text-[#4a5163]",
  amber: "bg-ca-cream text-ca-amber",
  yellow: "bg-[#fff0bf] text-ca-amber",
  red: "bg-ca-rose text-ca-red",
};

export function Badge({ tone = "grey", dot = false, icon: Icon, square = false, className = "", children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] leading-tight font-semibold ${square ? "rounded-md" : "rounded-full"} ${BADGE_STYLES[tone]} ${className}`}>
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />}
      {Icon && <Icon size={13} className="shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Card({ as: Tag = "section", className = "", children, ...props }) {
  return <Tag className={`rounded-xl bg-white shadow-[0_1px_3px_rgba(19,27,46,0.06)] ${className}`} {...props}>{children}</Tag>;
}

export function Meter({ value, label, color = "bg-ca-teal", track = "bg-ca-lav2", className = "h-2" }) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className={`overflow-hidden rounded-full ${track} ${className}`}>
      <div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, className = "" }) {
  return (
    <label className={`flex min-h-10 items-center gap-2.5 rounded-lg bg-ca-lav px-3 focus-within:ring-2 focus-within:ring-blue-300 ${className}`}>
      <Search size={17} className="shrink-0 text-ca-muted" aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="w-full min-w-0 bg-transparent py-2 text-[14px] outline-none" />
    </label>
  );
}

// options: array of strings, or of { value, label }.
export function Select({ value, onChange, options, label, className = "", ...props }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={`min-h-10 min-w-0 rounded-lg px-3 py-2 text-[14px] font-medium text-ca-ink ${className || "bg-ca-lav"}`} {...props}>
      {options.map((option) => {
        const item = typeof option === "string" ? { value: option, label: option } : option;
        return <option key={item.value} value={item.value}>{item.label}</option>;
      })}
    </select>
  );
}

export function Field({ label, required = false, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-semibold text-ca-ink">{label}{required && <span className="text-ca-red"> *</span>}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-[12px] font-medium text-ca-red">{error}</span>}
    </label>
  );
}

// Native <dialog>: focus trapping, Escape and background inertness come from the browser.
// Render it only while open.
export function Modal({ title, subtitle, icon: Icon, iconClass = "bg-ca-lav text-ca-navy", onClose, footer, children, width = "max-w-xl" }) {
  const { t } = useT();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${width} flex-col overflow-hidden rounded-xl bg-white p-0 text-ca-ink shadow-2xl backdrop:bg-ca-ink/50 backdrop:backdrop-blur-sm open:flex`}
    >
      <div className="flex items-start gap-3 px-6 pt-6 pb-4">
        {Icon && <span className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconClass}`}><Icon size={20} aria-hidden="true" /></span>}
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] leading-7 font-semibold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12px] font-medium tracking-wide text-ca-muted">{subtitle}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={t("Close")} className="rounded-lg p-1.5 text-ca-muted hover:bg-ca-lav"><X size={18} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-between gap-3 bg-ca-lav px-6 py-4">{footer}</div>}
    </dialog>
  );
}

export function Confirm({ title, body, confirmLabel, variant = "navy", icon, onConfirm, onClose }) {
  const { t } = useT();
  return (
    <Modal
      title={title}
      icon={icon}
      onClose={onClose}
      width="max-w-lg"
      footer={<><Button variant="soft" onClick={onClose}>{t("Cancel")}</Button><Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button></>}
    >
      <p className="text-[14px] leading-6 text-ca-muted">{body}</p>
    </Modal>
  );
}

export function DetailList({ items }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-lg bg-ca-lav p-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[12px] font-medium text-ca-muted">{label}</dt>
          <dd className="mt-0.5 text-[14px] font-semibold break-words text-ca-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function pageWindow(page, pages) {
  const wanted = [1, page - 1, page, page + 1, pages];
  if (page <= 2) wanted.push(3);
  if (page >= pages - 1) wanted.push(pages - 2);
  return [...new Set(wanted)].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
}

export function Pagination({ page, pages, onChange }) {
  const { t } = useT();
  const numbers = pageWindow(page, pages);
  const arrow = "rounded-md p-1.5 text-ca-navy hover:bg-ca-lav2 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent";
  return (
    <nav aria-label={t("Pagination")} className="flex items-center gap-1 text-[13px] font-semibold">
      <button type="button" aria-label={t("Previous page")} disabled={page <= 1} onClick={() => onChange(page - 1)} className={arrow}><ChevronLeft size={16} className="rtl:rotate-180" /></button>
      {numbers.map((n, index) => (
        <span key={n} className="flex items-center gap-1">
          {index > 0 && n - numbers[index - 1] > 1 && <span className="px-1 text-ca-muted">…</span>}
          <button type="button" aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)} className={`min-w-7 rounded-md px-2 py-1 ${n === page ? "bg-ca-navy text-white" : "text-ca-ink hover:bg-ca-lav2"}`}>{n}</button>
        </span>
      ))}
      <button type="button" aria-label={t("Next page")} disabled={page >= pages} onClick={() => onChange(page + 1)} className={arrow}><ChevronRight size={16} className="rtl:rotate-180" /></button>
    </nav>
  );
}

export function EmptyState({ icon: Icon, title, body, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-ca-lav2 text-ca-navy"><Icon size={22} aria-hidden="true" /></span>}
      <p className="text-[16px] font-semibold text-ca-ink">{title}</p>
      {body && <p className="mt-1 max-w-md text-[14px] text-ca-muted">{body}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function Toast({ message }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
      {message && <p className="rounded-lg bg-ca-ink px-5 py-3 text-[14px] font-medium text-white shadow-xl">{message}</p>}
    </div>
  );
}
