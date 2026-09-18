import type { AnswerLogEntry } from "./history";

/** Where everyone starts, and how far one guess can move you. */
export const START_ELO = 1200;
const K = 32;

/**
 * A Codeforces-flavoured Elo for tag-guessing: each answered problem is an
 * opponent rated at its own difficulty, and you "beat" it by naming its tag.
 * Guessing the tag of a 2400 is worth more than guessing the tag of an 800, and
 * missing an 800 costs more than missing a 2400.
 *
 * Path-dependent, so it is folded here over the answer log rather than
 * aggregated in a view. Unrated problems have no opponent rating and are
 * skipped -- they still count as guesses, just not as rated ones.
 */
export function computeElo(log: readonly AnswerLogEntry[]): number | null {
  let rating: number | null = null;
  for (const entry of log) {
    if (entry.rating === null) continue;
    if (rating === null) rating = START_ELO;
    const expected = 1 / (1 + 10 ** ((entry.rating - rating) / 400));
    rating += K * ((entry.correct ? 1 : 0) - expected);
  }
  return rating === null ? null : Math.round(rating);
}
