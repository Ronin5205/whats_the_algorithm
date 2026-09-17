import { useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

/**
 * Landing page for the emailed recovery link. Supabase exchanges the token in
 * the URL for a session before React renders, so "signed in" here means the
 * link was valid.
 */
export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const ids = useId();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await updatePassword(password);
      navigate("/dashboard", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex page-fill max-w-xl pr-5">
      <div className="notebook-margin flex flex-1 flex-col justify-center gap-10 py-16 pl-8 sm:pl-10">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-bright">
            pick a new <span className="text-accent">password</span>
          </h1>
          {!loading && !user && (
            <p className="text-base leading-7 text-sub">
              This link has expired or has already been used.{" "}
              <Link to="/forgot-password" className="text-iris underline-offset-4 hover:underline">
                Send yourself another
              </Link>
              .
            </p>
          )}
        </header>

        {user && (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor={`${ids}-password`} className="block text-sm text-sub">
                new password
              </label>
              <input
                id={`${ids}-password`}
                type="password"
                required
                minLength={6}
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                aria-describedby={error ? `${ids}-error` : undefined}
                className="w-full rounded bg-surface px-4 py-3 text-base text-bright outline-none"
              />
              <p className="text-xs text-sub/70">at least 6 characters</p>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="cursor-pointer rounded bg-surface px-8 py-3.5 text-base font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.98] disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text"
            >
              {pending ? "saving…" : "save it"}
            </button>
          </form>
        )}

        {error && (
          <p id={`${ids}-error`} role="alert" className="text-base text-err">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
