import { useEffect, useState } from "react";
import { fetchAcademyPracticeProblems, type AcademyProblem } from "./supabase";

export type PracticeProblems = {
  problems: AcademyProblem[];
  /** True while the list for the current tag is in flight. */
  loading: boolean;
  error: string | null;
};

/** Practice problems for one academy tag, refetched whenever the tag changes. */
export function usePracticeProblems(tag: string): PracticeProblems {
  const [problems, setProblems] = useState<AcademyProblem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchAcademyPracticeProblems(tag)
      .then((rows) => {
        if (!cancelled) setProblems(rows);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tag]);

  return { problems, loading, error };
}
