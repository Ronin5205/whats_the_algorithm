import type { Question } from "./quiz";
import { supabase } from "./supabase";

export type Round = {
  id: string;
  length: number;
  score: number;
  created_at: string;
};

/** One answer, oldest first, with the difficulty it was given against. */
export type AnswerLogEntry = {
  rating: number | null;
  correct: boolean;
};

export type TagAccuracy = {
  tag: string;
  asked: number;
  correct: number;
};

/**
 * Persists one finished round for the signed-in user. Writes the round first so
 * the answers have a parent to hang off — RLS on quiz_answers authorises via
 * that parent row.
 */
export async function saveRound(
  userId: string,
  questions: Question[],
  answers: (string | null)[],
): Promise<void> {
  const score = questions.filter((question, i) => answers[i] === question.answer).length;

  const { data: round, error: roundError } = await supabase
    .from("quiz_rounds")
    .insert({ user_id: userId, length: questions.length, score })
    .select("id")
    .single();
  if (roundError) throw new Error(`Could not save the round: ${roundError.message}`);

  const { error: answersError } = await supabase.from("quiz_answers").insert(
    questions.map((question, i) => ({
      round_id: round.id,
      problem_id: question.problem.id,
      answer_tag: question.answer,
      selected_tag: answers[i],
    })),
  );
  if (answersError) throw new Error(`Could not save the round: ${answersError.message}`);
}

/** Most recent rounds first. RLS restricts this to the caller's own rows. */
export async function fetchRounds(limit = 20): Promise<Round[]> {
  const { data, error } = await supabase
    .from("quiz_rounds")
    .select("id, length, score, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load your history: ${error.message}`);
  return data ?? [];
}

export async function fetchTagAccuracy(): Promise<TagAccuracy[]> {
  const { data, error } = await supabase.from("user_tag_accuracy").select("tag, asked, correct");
  if (error) throw new Error(`Could not load your tag breakdown: ${error.message}`);
  return data ?? [];
}

/**
 * Every answer the caller has ever given, oldest first -- the order matters,
 * since computeElo folds over it. One row per question answered, which stays
 * small for a single user.
 */
export async function fetchAnswerLog(): Promise<AnswerLogEntry[]> {
  const { data, error } = await supabase
    .from("user_answer_log")
    .select("rating, correct")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error(`Could not load your guesses: ${error.message}`);
  return data ?? [];
}
