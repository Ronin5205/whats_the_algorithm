import { NavLink, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../lib/auth";
import { Logo } from "./Logo";

const link = ({ isActive }: { isActive: boolean }) =>
  `transition-colors ${isActive ? "text-accent" : "text-sub hover:text-text"}`;

/**
 * Header shared by every page. Kept to one muted line so it never competes with
 * a problem statement below it.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center gap-6 px-5 py-4 text-sm sm:px-8">
        <NavLink to="/" className="flex items-center gap-2 text-accent" aria-label="Home">
          <Logo className="h-5 w-5" />
        </NavLink>

        <nav className="flex items-center gap-5">
          <NavLink to="/" className={link} end>
            quiz
          </NavLink>
          <NavLink to="/academy" className={link}>
            academy
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={link}>
              dashboard
            </NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-5">
          {user ? (
            <>
              <span className="hidden text-sub sm:inline">{profile?.display_name ?? "…"}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="cursor-pointer text-sub transition-colors hover:text-text"
              >
                sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={link}>
                sign in
              </NavLink>
              <NavLink to="/signup" className={link}>
                sign up
              </NavLink>
            </>
          )}
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
}
