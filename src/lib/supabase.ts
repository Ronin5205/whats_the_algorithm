import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env " +
      "and fill in the project URL and the publishable (anon) key — never the secret key, " +
      "which Vite would inline into the public bundle.",
  );
}

/** Read-only browser client. `public.problems` exposes a "Public read access" policy. */
export const supabase = createClient(url, key, { auth: { persistSession: false } });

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
};

/** One round's worth of problems, sampled server-side (see random_quiz_problems). */
export async function fetchRandomProblems(n: number): Promise<Problem[]> {
  const { data, error } = await supabase.rpc("random_quiz_problems", { n });
  if (error) throw new Error(`Could not load problems: ${error.message}`);
  return (data ?? []) as Problem[];
}
