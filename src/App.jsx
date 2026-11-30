import { useCallback, useEffect, useState } from "react";
import axios from "axios";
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
import Notfound from "./pages/Notfound";
import { collegeAdminRoutes } from "./pages/CollegeAdmin/routes";
import VerifyCertificate from "./pages/PublicVerification/VerifyCertificate";
import { getDashboardPath } from "./utils/roles";
import "./index.css";
import { I18nProvider } from "./i18n";
import Statesuccess from "./pages/Forgetpassword/Statesuccess";
import ResetPassword from "./pages/Forgetpassword/Resetpassword";
import ForgotPassword from "./pages/Forgetpassword/ForgotPassword";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");

export default function App() {
  const [userData, setUserData] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const saveUserData = useCallback(async function saveUserData() {
    // API: بعد استعادة الـ token، يمكن استبدال قراءة بيانات المستخدم من JWT/localStorage بطلب GET /api/auth/me.
    let token = localStorage.getItem("userToken");

    if (!token) {
      setUserData(null);
      setAuthLoading(false);
      return null;
    }

    try {
      let decoded = jwtDecode(token);
      if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
        const refreshToken = sessionStorage.getItem("refresh_token");
        if (!refreshToken) throw new Error("Session expired");

        const { data } = await axios.post(`${API_BASE_URL}/api/auth/refresh`, { refreshToken });
        const refreshedData = data?.data || data;
        const newAccessToken = refreshedData?.access_token || refreshedData?.accessToken || refreshedData?.token;
        const newRefreshToken = refreshedData?.refresh_token || refreshedData?.refreshToken;
        if (!newAccessToken) throw new Error("Refresh response did not include an access token");

        token = newAccessToken;
        localStorage.setItem("userToken", newAccessToken);
        sessionStorage.setItem("access_token", newAccessToken);
        if (newRefreshToken) sessionStorage.setItem("refresh_token", newRefreshToken);
        decoded = jwtDecode(newAccessToken);
        if (decoded.exp && decoded.exp * 1000 <= Date.now()) throw new Error("Refreshed session expired");
      }

      let profile = decoded;
      try {
        const savedProfile = localStorage.getItem("opream_user");
        if (savedProfile) profile = JSON.parse(savedProfile);
      } catch {
        localStorage.removeItem("opream_user");
      }

      setUserData(profile);
      setAuthLoading(false);
      return profile;
    } catch (error) {
      if (import.meta.env.DEV) console.warn("SESSION ERROR:", error.message);
      localStorage.removeItem("userToken");
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
      localStorage.removeItem("opream_user");
      setUserData(null);
      setAuthLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    saveUserData();
  }, [saveUserData]);

  const enterDevelopmentSession = useCallback((profile) => {
    setUserData(profile);
    setAuthLoading(false);
  }, []);

  function logOut() {
    // API: أضف POST logout هنا إذا كان الـ backend يدعم إبطال refresh token؛ التنظيف المحلي وحده لا يبطل الجلسة على الخادم.
    localStorage.removeItem("userToken");
    localStorage.removeItem("opream_user");
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");
    setUserData(null);
    window.location.assign("/login");
  }

  const router = createBrowserRouter([
    {
      path: "/login",
      element: <Login saveUserData={saveUserData} onDevLogin={enterDevelopmentSession} />,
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
      path: "/verify-certificate/:number?",
      element: <VerifyCertificate />,
    },
    collegeAdminRoutes({ userData, loading: authLoading, logOut }),
    {
      path: "/",
      element: <Layout userData={userData} logOut={logOut} />,
      children: [
        {
          index: true,
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Navigate to={getDashboardPath(userData)} replace />
            </ProtectedRoute>
          ),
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
          path: "students",
          element: <Navigate to="/college-admin/students" replace />,
        },
        {
          path: "import-students",
          element: <Navigate to="/college-admin/bulk-import" replace />,
        },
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
  ]);

  return (
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  );
}
