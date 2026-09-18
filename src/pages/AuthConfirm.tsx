import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

/**
 * Landing page for every emailed auth link. The templates in
 * `supabase/templates/` point at this route on our own domain — rather than at
 * the Supabase project's verify endpoint — so the link's host matches the
 * sending domain and the mail stops being spam-foldered. Verifying the token
 * hash here is what the Supabase endpoint would otherwise have done for us.
 */

/** The `type` values our templates send. Anything else did not come from us. */
const OTP_TYPES = ["signup", "email", "invite", "magiclink", "recovery", "email_change"] as const;

function otpType(value: string | null): EmailOtpType | null {
  return (OTP_TYPES as readonly string[]).includes(value ?? "") ? (value as EmailOtpType) : null;
}

/** `next` arrives from an email, so only same-origin paths are honoured. */
function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export default function AuthConfirm() {
  const [params] = useSearchParams();
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spent = useRef(false);

  const tokenHash = params.get("token_hash");
  const type = otpType(params.get("type"));
  const next = safeNext(params.get("next"));

  useEffect(() => {
    // The token is single-use: StrictMode's second pass must not spend it.
    if (spent.current) return;
    spent.current = true;

    if (!tokenHash || !type) {
      setError("This link is missing its confirmation token.");
      return;
    }
    supabase.auth.verifyOtp({ token_hash: tokenHash, type }).then(({ error: cause }) => {
      if (cause) setError(cause.message);
      else setVerified(true);
    });
  }, [tokenHash, type]);

  if (verified) return <Navigate to={next} replace />;

  return (
    <div className="mx-auto flex page-fill max-w-xl pr-5">
      <div className="notebook-margin flex flex-1 flex-col justify-center gap-6 py-16 pl-8 sm:pl-10">
        {error === null ? (
          <p className="text-base text-sub">confirming&hellip;</p>
        ) : (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-bright">
              that link didn&apos;t <span className="text-accent">work</span>
            </h1>
            <p role="alert" className="text-base leading-7 text-err">
              {error}
            </p>
            <p className="text-base leading-7 text-sub">
              Confirmation links expire and can only be used once.{" "}
              <Link to="/login" className="text-iris underline-offset-4 hover:underline">
                Sign in
              </Link>{" "}
              or{" "}
              <Link to="/forgot-password" className="text-iris underline-offset-4 hover:underline">
                send yourself a new one
              </Link>
              .
            </p>
          </>
        )}
      </div>
    </div>
  );
}
