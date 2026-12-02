import { Navigate } from "react-router-dom";
import ProtectedRoute from "../../Component/ProtectedRoute";
import { COLLEGE_ADMIN_ROLES } from "../../utils/roles";
import CollegeAdminLayout from "./layout/CollegeAdminLayout";
import Dashboard from "./Dashboard";
import OpportunityApproval from "./OpportunityApproval";
import StudentManagement from "./StudentManagement";
import CompanyManagement from "./CompanyManagement";
import StudentResults from "./StudentResults";
import PlacementApproval from "./PlacementApproval";
import BulkImport from "./BulkImport";
import AdminNotifications from "./AdminNotifications";
import AdminProfile from "./AdminProfile";

export function collegeAdminRoutes({ userData, loading, logOut }) {
  return {
    path: "/college-admin",
    element: (
      <ProtectedRoute userData={userData} loading={loading} allowedRoles={COLLEGE_ADMIN_ROLES}>
        <CollegeAdminLayout userData={userData} logOut={logOut} />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: <Dashboard /> },
      { path: "opportunity-approval", element: <OpportunityApproval /> },
      { path: "students", element: <StudentManagement /> },
      { path: "companies", element: <CompanyManagement /> },
      { path: "results", element: <StudentResults /> },
      { path: "placement-approval", element: <PlacementApproval /> },
      { path: "bulk-import", element: <BulkImport /> },
      { path: "notifications", element: <AdminNotifications /> },
      { path: "profile", element: <AdminProfile /> },
      { path: "*", element: <Navigate to="/college-admin/dashboard" replace /> },
    ],
  };
}
