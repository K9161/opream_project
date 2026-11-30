import { Navigate, useLocation } from "react-router-dom";
import { getDashboardPath, getRole } from "../utils/roles";

export default function ProtectedRoute({ userData, loading = false, allowedRoles, children }) {
  const location = useLocation();

  // Wait for the saved session to be checked before redirecting.
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status">
        <p className="text-sm text-slate-500">Loading your session...</p>
      </div>
    );
  }

  if (!userData) {
    const returnUrl = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  // UI guard only: the API must check the role on every request too.
  if (allowedRoles && !allowedRoles.includes(getRole(userData))) {
    return <Navigate to={getDashboardPath(userData)} replace />;
  }

  return children;
}
