import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./components/AdminLayout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { AiMonitorPage } from "./pages/AiMonitorPage";
import { LoginPage } from "./pages/LoginPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsAuditPage } from "./pages/SettingsAuditPage";
import { SettingsProfilePage } from "./pages/SettingsProfilePage";
import { SettingsSecurityPage } from "./pages/SettingsSecurityPage";
import { StoragePage } from "./pages/StoragePage";
import { UserDetailPage } from "./pages/UserDetailPage";
import { UsersPage } from "./pages/UsersPage";

function ProtectedRoutes() {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-[var(--muted-foreground)]">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/login" replace />;
  }

  return <AdminLayout />;
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoutes />}>
                <Route path="/" element={<OverviewPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/users/:uid" element={<UserDetailPage />} />
                <Route path="/ai" element={<AiMonitorPage />} />
                <Route path="/storage" element={<StoragePage />} />
                <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
                <Route path="/settings/profile" element={<SettingsProfilePage />} />
                <Route path="/settings/security" element={<SettingsSecurityPage />} />
                <Route path="/settings/audit-log" element={<SettingsAuditPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
