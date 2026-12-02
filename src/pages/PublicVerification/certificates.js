// API: استبدل البحث بـ GET التحقق العام من الشهادة. التحقق من التوقيع والـ hash يتم على الخادم فقط.
const DEMO_CERTIFICATES = [
  {
    number: "OPR-2024-CS-8891", name: "Kareem Al-Sayed", track: "Full Stack & Cloud Systems Engineering", company: "Apex Cloud Solutions", tier: "Strategic Tier-1 Corporate Partner",
    issued: "May 20, 2025", period: "Jan 12, 2025 – May 15, 2025", weeks: 18, hours: 640, ects: "6.0",
    hash: "e7b39a48d08c2bfbc02341f20ac8902d53bfce3f6c8d7120a1738d8f99e4b192", signer: "Dr. Abdulrahman Al-Khowaiter", timestamp: "2025.05.20 14:02:18 UTC",
  },
];

export function normalizeNumber(value) {
  return String(value || "").trim().toUpperCase();
}

export function findCertificate(value) {
  return DEMO_CERTIFICATES.find((item) => item.number === normalizeNumber(value)) || null;
}
