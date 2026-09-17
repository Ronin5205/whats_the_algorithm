import { useId, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

type Props = { mode: "login" | "signup" };

const field =
  "w-full rounded bg-surface px-4 py-3 text-base text-bright outline-none placeholder:text-sub/60";

/**
 * Sign-in and sign-up are the same three-field form; only the display-name row,
 * the copy and the call differ, so they share one component.
 */
export function AuthForm({ mode }: Props) {
  const isSignup = mode === "signup";
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const ids = useId();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Where RequireAuth bounced the user from, so they land back there.
  const next = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (isSignup) {
        const signedIn = await signUp(email, password, displayName);
        if (!signedIn) {
          setNotice("Check your inbox for the confirmation link, then sign in.");
          return;
        }
      } else {
        await signIn(email, password);
      }
      navigate(next, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex page-fill max-w-xl pr-5">
      <div className="notebook-margin flex flex-1 flex-col justify-center gap-8 py-16 pl-8 sm:pl-10">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-bright">
            {isSignup ? (
              <>
                make an <span className="text-accent">account</span>
              </>
            ) : (
              <>
                welcome <span className="text-accent">back</span>
              </>
            )}
          </h1>
          <p className="text-base leading-7 text-sub">
            {isSignup
              ? "The quiz works fine without one — an account is only so your rounds are kept."
              : "Sign in to pick your history back up."}
          </p>
        </header>

        <form onSubmit={submit} className="space-y-5" noValidate>
          {isSignup && (
            <div className="space-y-2">
              <label htmlFor={`${ids}-name`} className="block text-sm text-sub">
                display name
              </label>
              <input
                id={`${ids}-name`}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="nickname"
                maxLength={40}
                className={field}
                placeholder="how you want to be listed"
              />
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor={`${ids}-email`} className="block text-sm text-sub">
              email
            </label>
            <input
              id={`${ids}-email`}
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              className={field}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor={`${ids}-password`} className="block text-sm text-sub">
              password
            </label>
            <input
              id={`${ids}-password`}
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isSignup ? "new-password" : "current-password"}
              aria-describedby={error ? `${ids}-error` : undefined}
              className={field}
            />
            {isSignup && <p className="text-xs text-sub/70">at least 6 characters</p>}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="cursor-pointer rounded bg-surface px-8 py-3.5 text-base font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.98] disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text"
          >
            {pending ? "one sec…" : isSignup ? "create account" : "sign in"}
          </button>
        </form>

        {error && (
          <p id={`${ids}-error`} role="alert" className="text-base text-err">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-base text-accent">
            {notice}
          </p>
        )}

        {!isSignup && (
          <p className="text-sm text-sub">
            <Link to="/forgot-password" className="text-iris underline-offset-4 hover:underline">
              forgot your password?
            </Link>
          </p>
        )}

        <p className="text-sm text-sub">
          {isSignup ? "already have one? " : "no account yet? "}
          <Link
            to={isSignup ? "/login" : "/signup"}
            state={location.state}
            className="text-iris underline-offset-4 hover:underline"
          >
            {isSignup ? "sign in" : "sign up"}
          </Link>
        </p>
      </div>
    </div>
  );
}
