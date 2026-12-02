import { useState } from "react";
import { useT } from "../i18n/useT";

const RADIUS = 40;
const STROKE = 11;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 1.2; // white space between slices, in viewBox units

export default function DonutChart({ data, unit }) {
  const { t } = useT();
  const [active, setActive] = useState(null);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const slices = data.map((item, index) => {
    const before = data.slice(0, index).reduce((sum, previous) => sum + previous.value, 0);
    return { ...item, share: item.value / total, offset: before / total };
  });
  const shown = slices.find((item) => item.label === active);

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
      <svg viewBox="0 0 100 100" className="h-48 w-48 shrink-0" role="img" aria-label={data.map((item) => `${t(item.label)}: ${item.value}`).join(", ")}>
        <g transform="rotate(-90 50 50)">
          {slices.map((item) => (
            <circle
              key={item.label} cx="50" cy="50" r={RADIUS} fill="none" stroke={item.color} strokeWidth={STROKE}
              strokeDasharray={`${Math.max(item.share * LENGTH - GAP, 0)} ${LENGTH}`}
              strokeDashoffset={-(item.offset * LENGTH + GAP / 2)}
              opacity={active && active !== item.label ? 0.35 : 1}
              onMouseEnter={() => setActive(item.label)} onMouseLeave={() => setActive(null)}
            />
          ))}
        </g>
        <text x="50" y="50" textAnchor="middle" fontSize="13" fontWeight="700" fill="#131b2e">{shown ? shown.value : total}</text>
        <text x="50" y="61" textAnchor="middle" fontSize="6.5" fill="#5b6478">{shown ? `${t(shown.label)} · ${Math.round(shown.share * 100)}%` : t(unit)}</text>
      </svg>
      <ul className="min-w-44 flex-1">
        {slices.map((item) => (
          <li key={item.label} onMouseEnter={() => setActive(item.label)} onMouseLeave={() => setActive(null)} className="flex items-center gap-3 rounded-md px-2 py-2.5 text-[14px] hover:bg-ca-lav">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: item.color }} />
            <span className="flex-1">{t(item.label)}</span>
            <span className="text-[12px] text-ca-muted">{Math.round(item.share * 100)}%</span>
            <span className="w-12 text-end font-bold">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
