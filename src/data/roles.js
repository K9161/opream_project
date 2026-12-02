// Maps the backend user role to a sidebar group and a landing page.

export function roleGroup(user) {
  const raw = String(user?.role || user?.user?.role || user?.type || "").toLowerCase();
  if (!raw) return null;
  if (raw.includes("student")) return "student";
  if (raw.includes("mentor")) return "mentor";
  if (raw.includes("company")) return "company";
  if (raw.includes("college") || raw.includes("admin") || raw.includes("university")) return "college";
  return null;
}

const HOME = {
  student: "/internship",
  mentor: "/mentor/dashboard",
  company: "/company/dashboard",
  college: "/college-admin",
};

export function homePathFor(user) {
  return HOME[roleGroup(user)] || "/internship";
}
