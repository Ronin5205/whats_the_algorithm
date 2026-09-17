import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { saveRound } from "../lib/history";
import type { Question } from "../lib/quiz";

type Props = { questions: Question[]; answers: (string | null)[] };

type State = "idle" | "saving" | "saved" | "failed";

/**
 * Writes a finished round to the signed-in user's history, once. Signed out the
 * round is simply not kept — the quiz itself never requires an account.
 */
export function SaveNote({ questions, answers }: Props) {
  const { user, loading } = useAuth();
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);
  // StrictMode mounts effects twice in development; without this the round
  // would be written twice.
  const attempted = useRef(false);

  useEffect(() => {
    if (loading || !user || attempted.current) return;
    attempted.current = true;
    setState("saving");
    saveRound(user.id, questions, answers)
      .then(() => setState("saved"))
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : String(cause));
        setState("failed");
      });
  }, [loading, user, questions, answers]);

  if (loading) return null;

  if (!user) {
    return (
      <p className="text-sm text-sub">
        <Link to="/login" className="text-iris underline-offset-4 hover:underline">
          sign in
        </Link>{" "}
        to keep your rounds.
      </p>
    );
  }

  if (state === "failed") {
    return (
      <p role="alert" className="text-sm text-err">
        {error}
      </p>
    );
  }

  return (
    <p className="text-sm text-sub">
      {state === "saved" ? (
        <>
          saved to your{" "}
          <Link to="/dashboard" className="text-iris underline-offset-4 hover:underline">
            dashboard
          </Link>
          .
        </>
      ) : (
        "saving…"
      )}
    </p>
  );
}
