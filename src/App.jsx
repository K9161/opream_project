
import { useCallback, useEffect, useMemo, useState } from "react";
import { jwtDecode } from "jwt-decode";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";

import Layout from "./Component/Layout";
import Login from "./pages/Login";
import ProtectedRoute from "./Component/ProtectedRoute";
import Profile from "./Component/profile";
import Exams from "./pages/Exams";
import Applications from "./pages/Applications";
import Notifications from "./pages/Notifications";
import Internship from "./pages/internship";
import InternshipDetails from "./pages/InternshipDetails";
import ApplyInternship from "./pages/ApplyInternship";
import ExamTaking from "./pages/ExamTaking";
import Students from "./pages/Students";
import CollegeAdmin from "./pages/CollegeAdmin";
import MyProgress from "./pages/MyProgress";
import MyTraining from "./pages/MyTraining";
import MySchedule from "./pages/MySchedule";
import MyTasks from "./pages/MyTasks";
import MyResults from "./pages/MyResults";
import CollegeCompanies from "./pages/CollegeCompanies";
import CollegeApprovals from "./pages/CollegeApprovals";
import CollegeResults from "./pages/CollegeResults";
import CollegePlacements from "./pages/CollegePlacements";
import VerifyCertificate from "./pages/VerifyCertificate";
import CompanyDashboard from "./pages/CompanyDashboard";
import CompanyBranches from "./pages/CompanyBranches";
import CompanyMentors from "./pages/CompanyMentors";
import CompanyOpportunities from "./pages/CompanyOpportunities";
import CompanyQuestions from "./pages/CompanyQuestions";
import CompanyInterviews from "./pages/CompanyInterviews";
import CompanyDecisions from "./pages/CompanyDecisions";
import CompanyApplicants from "./pages/CompanyApplicants";
import MentorDashboard from "./pages/MentorDashboard";
import MentorTasks from "./pages/MentorTasks";
import MentorReports from "./pages/MentorReports";
import TrainingSeasons from "./pages/TrainingSeasons";
import ImportStudents from "./pages/ImportStudents";
import Notfound from "./pages/Notfound";
import "./index.css";
import {
  authApi,
  asItem,
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setStoredUser,
  SESSION_EXPIRED_EVENT,
} from "./api";
import { homePathFor } from "./data/roles";
import { I18nProvider } from "./i18n";
import Statesuccess from "./pages/Forgetpassword/Statesuccess";
import ResetPassword from "./pages/Forgetpassword/Resetpassword";
import ForgotPassword from "./pages/Forgetpassword/ForgotPassword";

export default function App() {
  const [userData, setUserData] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const saveUserData = useCallback(async function saveUserData() {
    const token = getAccessToken();

    if (!token) {
      setUserData(null);
      setAuthLoading(false);
      return null;
    }

    try {
      const decoded = jwtDecode(token);
      // An expired access token is fine if a refresh token exists: the API client refreshes on the first 401.
      if (decoded.exp && decoded.exp * 1000 <= Date.now() && !getRefreshToken()) {
        throw new Error("Session expired");
      }

      let profile = getStoredUser();
      if (!profile) {
        try {
          profile = asItem(await authApi.me(), "user", "profile");
          setStoredUser(profile);
        } catch {
          profile = decoded;
        }
      }

      setUserData(profile);
      setAuthLoading(false);
      return profile;
    } catch (error) {
      if (import.meta.env.DEV) console.warn("SESSION ERROR:", error.message);
      clearSession();
      setUserData(null);
      setAuthLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    // Session restoration must publish the restored user into React state on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    saveUserData();
  }, [saveUserData]);

  // The API client fires this event when the refresh token is no longer valid.
  useEffect(() => {
    function onExpired() {
      setUserData(null);
      if (!window.location.pathname.startsWith("/login")) {
        const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `/login?returnUrl=${returnUrl}`;
      }
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const logOut = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // the local session is cleared either way
    }
    clearSession();
    setUserData(null);
    window.location.href = "/login";
  }, []);

  const router = useMemo(() => createBrowserRouter([
    {
      path: "/login",
      element: <Login saveUserData={saveUserData} />,
    },
    {
      path: "/forgot-password",
      element: <ForgotPassword />,
    },
    {
      path: "/Statesuccess",
      element: <Statesuccess />,
    },
    {
      path: "/reset-password",
      element: <ResetPassword />,
    },
    {
      path: "/activate",
      element: <ResetPassword mode="activate" />,
    },
    {
      path: "/verify",
      element: <VerifyCertificate />,
    },
    {
      path: "/",
      element: <Layout userData={userData} logOut={logOut} />,
      children: [
        {
          index: true,
          element: <Navigate to={userData ? homePathFor(userData) : "/internship"} replace />,
        },
        {
          path: "internship",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Internship />
            </ProtectedRoute>
          ),
        },
        {
          path: "internship/:id",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <InternshipDetails />
            </ProtectedRoute>
          ),
        },
        {
          path: "internship/:id/apply",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <ApplyInternship />
            </ProtectedRoute>
          ),
        },
        {
          path: "exams/:id/take",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <ExamTaking />
            </ProtectedRoute>
          ),
        },
        {
          path: "profile",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Profile userData={userData} />
            </ProtectedRoute>
          ),
        },
        {
          path: "exams",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Exams />
            </ProtectedRoute>
          ),
        },
        {
          path: "applications",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Applications />
            </ProtectedRoute>
          ),
        },
        {
          path: "notifications",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Notifications />
            </ProtectedRoute>
          ),
        },
        {
          path: "college-admin",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <CollegeAdmin />
            </ProtectedRoute>
          ),
        },
        {
          path: "students",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Students />
            </ProtectedRoute>
          ),
        },
        {
          path: "training-seasons",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <TrainingSeasons />
            </ProtectedRoute>
          ),
        },
        {
          path: "import-students",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <ImportStudents />
            </ProtectedRoute>
          ),
        },
        ...[
          ["my-training", MyTraining],
          ["my-schedule", MySchedule],
          ["my-tasks", MyTasks],
          ["my-results", MyResults],
          ["my-progress", MyProgress],
          ["college/companies", CollegeCompanies],
          ["college/approvals", CollegeApprovals],
          ["college/results", CollegeResults],
          ["college/placements", CollegePlacements],
          ["company/dashboard", CompanyDashboard],
          ["company/branches", CompanyBranches],
          ["company/mentors", CompanyMentors],
          ["company/opportunities", CompanyOpportunities],
          ["company/questions", CompanyQuestions],
          ["company/interviews", CompanyInterviews],
          ["company/decisions", CompanyDecisions],
          ["company/applicants", CompanyApplicants],
          ["mentor/dashboard", MentorDashboard],
          ["mentor/tasks", MentorTasks],
          ["mentor/reports", MentorReports],
        ].map(([path, Component]) => ({
          path,
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Component />
            </ProtectedRoute>
          ),
        })),
        {
          path: "*",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Notfound />
            </ProtectedRoute>
          ),
        },
      ],
    },
  ]), [userData, authLoading, logOut, saveUserData]);

  return (
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  );
}
