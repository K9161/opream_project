const FIRST = ["Ahmed", "Sarah", "Khalid", "Noura", "Mohammed", "Reem", "Faisal", "Huda", "Omar", "Lama", "Yousef", "Maha", "Tariq"];
const LAST = ["Al-Otaibi", "Al-Zahrani", "Al-Harbi", "Al-Qahtani", "Al-Dosari", "Al-Ghamdi", "Al-Shehri", "Al-Mutairi", "Al-Subaie", "Al-Anazi", "Al-Rashid"];

// 13 and 11 share no factor, so names only repeat after 143 rows.
export function demoName(index) {
  return `${FIRST[index % FIRST.length]} ${LAST[index % LAST.length]}`;
}

export function initials(name) {
  const parts = String(name || "").replace(/^Dr\.?\s+/i, "").trim().split(/\s+/);
  return parts.slice(0, 2).map((part) => part.replace(/^Al-/i, "")[0] || "").join("").toUpperCase();
}
