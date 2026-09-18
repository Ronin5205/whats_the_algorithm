import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

/**
 * The tags whose articles the signed-in user has marked as read. RLS restricts
 * this to the caller's own rows, so there is nothing to filter by here.
 */
export async function fetchCompletedTags(): Promise<string[]> {
  const { data, error } = await supabase.from("academy_progress").select("tag");
  if (error) throw new Error(`Could not load your academy progress: ${error.message}`);
  return (data ?? []).map((row) => row.tag as string);
}

export type AcademyProgress = {
  completed: ReadonlySet<string>;
  /** Null until the first load finishes, or while signed out. */
  loading: boolean;
  /** False when nobody is signed in — there is nowhere to save progress to. */
  canTrack: boolean;
  error: string | null;
  toggle: (tag: string) => Promise<void>;
};

/**
 * Academy progress for the current user. Toggling writes through to Supabase
 * and updates local state optimistically, rolling back if the write fails —
 * a checkbox that lies about having saved is worse than one that flickers.
 */
export function useAcademyProgress(): AcademyProgress {
  const { user } = useAuth();
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setCompleted(new Set());
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchCompletedTags()
      .then((tags) => {
        if (!cancelled) setCompleted(new Set(tags));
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
  }, [user]);

  const toggle = useCallback(
    async (tag: string) => {
      if (!user) return;
      const wasCompleted = completed.has(tag);

      const next = new Set(completed);
      if (wasCompleted) next.delete(tag);
      else next.add(tag);
      setCompleted(next);
      setError(null);

      const { error: writeError } = wasCompleted
        ? await supabase.from("academy_progress").delete().eq("tag", tag).eq("user_id", user.id)
        : await supabase.from("academy_progress").insert({ user_id: user.id, tag });

      if (writeError) {
        setCompleted(completed); // roll back to what the server still holds
        setError(`Could not save that: ${writeError.message}`);
      }
    },
    [completed, user],
  );

  return { completed, loading, canTrack: Boolean(user), error, toggle };
}
