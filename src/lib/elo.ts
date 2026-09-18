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
 *
 * Returns the rating after each rated answer, so a caller can plot the shape of
 * the climb as well as read off the current number.
 */
export function eloSeries(log: readonly AnswerLogEntry[]): number[] {
  const series: number[] = [];
  let rating = START_ELO;
  for (const entry of log) {
    if (entry.rating === null) continue;
    const expected = 1 / (1 + 10 ** ((entry.rating - rating) / 400));
    rating += K * ((entry.correct ? 1 : 0) - expected);
    series.push(rating);
  }
  return series;
}

/** The rating after the last rated answer, or null if none has been rated. */
export function computeElo(log: readonly AnswerLogEntry[]): number | null {
  const series = eloSeries(log);
  return series.length === 0 ? null : Math.round(series[series.length - 1]);
}
