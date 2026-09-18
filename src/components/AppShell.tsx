import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../lib/auth";
import { useHotkeys } from "../lib/hotkeys";
import { HotkeyHelp } from "./HotkeyHelp";
import { Logo } from "./Logo";

const link = ({ isActive }: { isActive: boolean }) =>
  `transition-colors ${isActive ? "text-accent" : "text-sub hover:text-text"}`;

/**
 * Header shared by every page. Kept to one muted line so it never competes with
 * a problem statement below it.
 *
 * It also owns the shortcuts that work everywhere: `g`-prefixed jumps, which
 * leave the single-letter namespace to whatever screen is open, and `?` for the
 * sheet that lists them.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [helpOpen, setHelpOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  useHotkeys([
    { keys: "?", label: "shortcuts", group: "everywhere", run: () => setHelpOpen((open) => !open) },
    { keys: "g q", label: "go to the quiz", group: "everywhere", run: () => navigate("/") },
    { keys: "g a", label: "go to the academy", group: "everywhere", run: () => navigate("/academy") },
    {
      keys: "g d",
      label: "go to your dashboard",
      group: "everywhere",
      run: () => navigate("/dashboard"),
      enabled: Boolean(user),
    },
    {
      keys: "g s",
      label: "sign in",
      group: "everywhere",
      run: () => navigate("/login"),
      enabled: !user,
    },
  ]);

  return (
    <div className="min-h-dvh">
      {/* First stop for a keyboard user: skips the nav straight to the page. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-accent"
      >
        skip to content
      </a>

      <header className="app-header mx-auto flex max-w-5xl items-center gap-6 px-5 text-sm sm:px-8">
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
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="keyboard shortcuts"
            title="keyboard shortcuts"
            className="hidden cursor-pointer rounded border border-line px-2 py-0.5 font-mono text-xs text-sub transition-colors hover:border-accent hover:text-accent sm:block"
          >
            ?
          </button>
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

      <main id="main">{children}</main>

      <HotkeyHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
