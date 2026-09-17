import type { Problem } from "./supabase";
import { TAG_PRIORITY, answerTag, isEligible, parseTags } from "./tags";

export const OPTION_COUNT = 4;
export const ROUND_LENGTHS = [5, 10, 20] as const;
export type RoundLength = (typeof ROUND_LENGTHS)[number];

export type Question = {
  problem: Problem;
  /** Every tag the problem carries, revealed after answering. */
  tags: string[];
  answer: string;
  options: string[];
};

function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Distractors are drawn from the whole tag vocabulary but exclude *every* tag
 * the problem actually carries — not just the answer — so a "wrong" option is
 * never secretly correct.
 */
function buildOptions(tags: string[], answer: string): string[] {
  const distractors = shuffle(TAG_PRIORITY.filter((tag) => !tags.includes(tag))).slice(
    0,
    OPTION_COUNT - 1,
  );
  return shuffle([answer, ...distractors]);
}

export function buildQuestions(problems: Problem[], count: number): Question[] {
  const questions: Question[] = [];
  for (const problem of problems) {
    if (questions.length === count) break;
    const tags = parseTags(problem.tags);
    if (!isEligible(tags)) continue; // belt-and-braces: the RPC already filters these
    const answer = answerTag(tags);
    questions.push({ problem, tags, answer, options: buildOptions(tags, answer) });
  }
  return questions;
}

export function problemUrl(problem: Problem): string {
  return `https://codeforces.com/problemset/problem/${problem.contest_id}/${problem.problem_index}`;
}
