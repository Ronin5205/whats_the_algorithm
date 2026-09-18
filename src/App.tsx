import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { AppShell } from "./components/AppShell";
import Academy, { AcademyTag } from "./pages/Academy";
import AuthConfirm from "./pages/AuthConfirm";
import { AuthProvider, useAuth } from "./lib/auth";
import { HotkeyProvider } from "./lib/hotkeys";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import Leaderboard from "./pages/Leaderboard";
import Login from "./pages/Login";
import Quiz from "./pages/Quiz";
import ResetPassword from "./pages/ResetPassword";
import Signup from "./pages/Signup";

/** Nothing on a protected page should render before the session is known. */
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="px-8 py-16 text-base text-sub">loading&hellip;</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Signing in from /login has nowhere to go back to, so bounce to the dashboard. */
function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <HotkeyProvider>
          <AppShell>
            <Routes>
              <Route path="/" element={<Quiz />} />
              <Route path="/academy" element={<Academy />} />
              <Route path="/academy/:slug" element={<AcademyTag />} />
              <Route
                path="/login"
                element={
                  <RedirectIfSignedIn>
                    <Login />
                  </RedirectIfSignedIn>
                }
              />
              <Route
                path="/signup"
                element={
                  <RedirectIfSignedIn>
                    <Signup />
                  </RedirectIfSignedIn>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <RedirectIfSignedIn>
                    <ForgotPassword />
                  </RedirectIfSignedIn>
                }
              />
              {/* Where every emailed auth link lands; it verifies the token and
                  forwards to ?next. */}
              <Route path="/auth/confirm" element={<AuthConfirm />} />
              {/* Not RedirectIfSignedIn: the recovery link deliberately arrives
                  with a session, and that session is what authorises the change. */}
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route
                path="/leaderboard"
                element={
                  <RequireAuth>
                    <Leaderboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </HotkeyProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
