/**
 * The full Codeforces tag vocabulary as it appears in `public.problems.tags`,
 * ordered by how often each tag occurs across the 10,632 quizzable problems —
 * rarest (most specific) first, most generic last.
 *
 * Frequencies were measured once against the live table; the order is frozen
 * here so a round is reproducible and the client never has to aggregate 11k
 * rows just to grade one answer. Counts are kept as comments so the list can be
 * re-derived if the dataset is ever reloaded.
 *
 * `*special` is deliberately absent: those problems are excluded from the quiz
 * entirely (see `isEligible` and `random_quiz_problems`).
 */
export const TAG_PRIORITY: readonly string[] = [
  "communication", //                9
  "schedules", //                   15
  "chinese remainder theorem", //   25
  "expression parsing", //          32
  "2-sat", //                       40
  "meet-in-the-middle", //          49
  "ternary search", //              68
  "string suffix structures", //   100
  "graph matchings", //            103
  "fft", //                        113
  "matrices", //                   140
  "flows", //                      159
  "hashing", //                    236
  "probabilities", //              266
  "shortest paths", //             290
  "interactive", //                294
  "games", //                      295
  "divide and conquer", //         361
  "dsu", //                        411
  "geometry", //                   412
  "two pointers", //               650
  "bitmasks", //                   706
  "strings", //                    793
  "combinatorics", //              833
  "number theory", //              887
  "trees", //                      956
  "dfs and similar", //           1054
  "graphs", //                    1198
  "sortings", //                  1227
  "binary search", //             1267
  "brute force", //               1962
  "data structures", //           2004
  "constructive algorithms", //   2080
  "dp", //                        2481
  "implementation", //            2946
  "math", //                      3437
  "greedy", //                    3505
];

const PRIORITY_INDEX = new Map(TAG_PRIORITY.map((tag, i) => [tag, i]));

/** `tags` is a plain comma-joined text column, e.g. `"implementation,math"`. */
export function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

/** Problems with no tags, or tagged `*special`, can't be quizzed on. */
export function isEligible(tags: string[]): boolean {
  return tags.length > 0 && !tags.includes("*special");
}

/**
 * The single tag a problem is quizzed on: the most specific one it carries.
 * An unrecognised tag sorts last, so it is only chosen if nothing else fits.
 */
export function answerTag(tags: string[]): string {
  return tags.reduce((best, tag) =>
    (PRIORITY_INDEX.get(tag) ?? Infinity) < (PRIORITY_INDEX.get(best) ?? Infinity) ? tag : best,
  );
}
