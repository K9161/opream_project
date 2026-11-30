// Single source of truth for role names and the landing page of each role.
export const COLLEGE_ADMIN_ROLES = ["admin", "college_admin"];

const ROLE_HOME = {
  student: "/internship",
  admin: "/college-admin/dashboard",
  college_admin: "/college-admin/dashboard",
  company: "/applications",
  company_admin: "/applications",
  mentor: "/exams",
};

export function getRole(userData) {
  const user = userData?.user || {};
  const rawRole =
    user.role || userData?.role || user.user_type || userData?.user_type || user.userType || userData?.userType;
  return String(rawRole || "student").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export function getDashboardPath(userData) {
  return ROLE_HOME[getRole(userData)] || "/internship";
}
