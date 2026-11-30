export function getAdminIdentity(userData) {
  const user = userData?.user || userData || {};
  return {
    name: user.name || [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "",
    title: user.jobTitle || user.title || "College Administrator",
    email: user.email || "",
  };
}
