import { DEFAULT_FILTERS, type QuizFilters } from "./filters";

/**
 * The ready-made rounds. Frozen content rather than a table, for the same
 * reason TAG_PRIORITY is: these are authored, not user data, and a round should
 * mean the same thing next week as it does today.
 *
 * Every tag named here must exist in TAG_PRIORITY (src/lib/tags.ts) or the
 * round will come back empty.
 */
export type Template = {
  id: string;
  name: string;
  blurb: string;
  filters: QuizFilters;
};

function template(
  id: string,
  name: string,
  blurb: string,
  overrides: Partial<QuizFilters>,
): Template {
  return { id, name, blurb, filters: { ...DEFAULT_FILTERS, ...overrides } };
}

export const TEMPLATES: readonly Template[] = [
  template("mixed", "mixed bag", "anything from the whole archive", {}),
  template("graphs", "graphs & trees", "traversals, shortest paths, dsu", {
    include: ["graphs", "trees", "dfs and similar", "shortest paths", "dsu", "graph matchings"],
  }),
  template("math", "math & number theory", "counting, primes, modular arithmetic", {
    include: ["math", "number theory", "combinatorics", "probabilities"],
  }),
  template("dp", "dp drill", "states and transitions, nothing else", {
    include: ["dp"],
  }),
  template("structures", "data structures", "when the trick is what you store it in", {
    include: ["data structures", "binary search", "two pointers", "sortings"],
  }),
  template("strings", "strings", "hashing, suffix structures, parsing", {
    include: ["strings", "string suffix structures", "hashing", "expression parsing"],
  }),
  template("geometry", "geometry", "shapes, angles, sweeps", {
    include: ["geometry"],
  }),
  template("greedy", "greedy & constructive", "figure out the rule, then build it", {
    include: ["greedy", "constructive algorithms"],
  }),
  template("games", "interactive & games", "adversaries, queries, forced wins", {
    include: ["interactive", "games", "2-sat"],
  }),
  template("bitmasks", "bitmasks & brute force", "small states, exhaustive search", {
    include: ["bitmasks", "brute force", "meet-in-the-middle"],
  }),
  template("flows", "flows & matchings", "max flow, min cut, bipartite matching", {
    include: ["flows", "graph matchings"],
  }),
  template("warmup", "warm-up", "rated 1200 and under", { ratingMax: 1200 }),
  template("deepend", "deep end", "rated 2100 and up", { ratingMin: 2100 }),
  template("expert", "expert", "rated 2600 and up", { ratingMin: 2600 }),
];

export const DEFAULT_TEMPLATE = TEMPLATES[0];
