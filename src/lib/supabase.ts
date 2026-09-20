import { createClient } from "@supabase/supabase-js";
import type { QuizFilters } from "./filters";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env " +
      "and fill in the project URL and the publishable (anon) key — never the secret key, " +
      "which Vite would inline into the public bundle.",
  );
}

/**
 * Browser client. `public.problems` is readable by `anon` ("Public read access"),
 * so the quiz works signed out; the session is persisted to localStorage so a
 * signed-in user stays signed in across reloads.
 */
export const supabase = createClient(url, key);

export type Example = { input: string; output: string };

export type Problem = {
  id: string;
  contest_id: number;
  problem_index: string;
  title: string;
  time_limit: string;
  memory_limit: string;
  statement: string;
  input_specification: string;
  output_specification: string;
  examples: Example[];
  note: string;
  tags: string;
  /** Codeforces difficulty; null for the problems Codeforces never rated. */
  rating: number | null;
};

/** Enough of a problem to recognise it in the manual picker's result list. */
export type ProblemSummary = Pick<
  Problem,
  "id" | "contest_id" | "problem_index" | "title" | "tags" | "rating"
>;

/**
 * One round's worth of problems, sampled server-side (see quiz_problems), with
 * problems the caller has already answered correctly coming last.
 */
export async function fetchQuizProblems(n: number, filters: QuizFilters): Promise<Problem[]> {
  const { data, error } = await supabase.rpc("quiz_problems", {
    n,
    include_tags: filters.include,
    exclude_tags: filters.exclude,
    rating_min: filters.ratingMin,
    rating_max: filters.ratingMax,
  });
  if (error) throw new Error(`Could not load problems: ${error.message}`);
  return (data ?? []) as Problem[];
}

/** PostgREST reads `,` `(` `)` as `or()` syntax, and `%`/`_` as ilike wildcards. */
function escapeSearch(query: string): string {
  return query.replace(/[,()%_\\]/g, " ").trim();
}

/**
 * Matches on problem id ("1A") or title, for the manual picker. Unquizzable
 * problems are left out so you can't hand-pick one that the round would then
 * silently drop.
 */
export async function searchProblems(query: string): Promise<ProblemSummary[]> {
  const term = escapeSearch(query);
  if (term === "") return [];
  const { data, error } = await supabase
    .from("problems")
    .select("id, contest_id, problem_index, title, tags, rating")
    .neq("tags", "")
    .not("tags", "like", "%*special%")
    .or(`id.ilike.%${term}%,title.ilike.%${term}%`)
    .order("id")
    .limit(8);
  if (error) throw new Error(`Could not search problems: ${error.message}`);
  return (data ?? []) as ProblemSummary[];
}

/** The full rows behind `QuizFilters.pinned`, in the order they were picked. */
export async function fetchProblemsByIds(ids: string[]): Promise<Problem[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from("problems").select("*").in("id", ids);
  if (error) throw new Error(`Could not load your chosen problems: ${error.message}`);
  const byId = new Map((data ?? []).map((problem) => [problem.id, problem as Problem]));
  return ids.map((id) => byId.get(id)).filter((problem): problem is Problem => Boolean(problem));
}

/** Enough of a problem to link to it and show its rating, in an academy "practice these" list. */
export type AcademyProblem = Pick<
  Problem,
  "id" | "contest_id" | "problem_index" | "title" | "rating"
>;

/**
 * Practice problems for one academy tag, low to high rating (see
 * academy_practice_problems), each picked to carry as few other tags as
 * possible so the technique stays recognisable in it.
 */
export async function fetchAcademyPracticeProblems(tag: string): Promise<AcademyProblem[]> {
  const { data, error } = await supabase.rpc("academy_practice_problems", { p_tag: tag });
  if (error) throw new Error(`Could not load practice problems: ${error.message}`);
  return (data ?? []) as AcademyProblem[];
}
