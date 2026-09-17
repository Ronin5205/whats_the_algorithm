import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const ids = useId();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await requestPasswordReset(email);
      setSent(true);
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
            forgot your <span className="text-accent">password</span>?
          </h1>
          <p className="text-base leading-7 text-sub">
            {sent
              ? "If that address has an account, a reset link is on its way. The link is good for one hour."
              : "Tell us the address you signed up with and we'll email you a reset link."}
          </p>
        </header>

        {!sent && (
          <form onSubmit={submit} className="space-y-5" noValidate>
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
                aria-describedby={error ? `${ids}-error` : undefined}
                className="w-full rounded bg-surface px-4 py-3 text-base text-bright outline-none placeholder:text-sub/60"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="cursor-pointer rounded bg-surface px-8 py-3.5 text-base font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.98] disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text"
            >
              {pending ? "sending…" : "send the link"}
            </button>
          </form>
        )}

        {error && (
          <p id={`${ids}-error`} role="alert" className="text-base text-err">
            {error}
          </p>
        )}

        <p className="text-sm text-sub">
          <Link to="/login" className="text-iris underline-offset-4 hover:underline">
            back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
