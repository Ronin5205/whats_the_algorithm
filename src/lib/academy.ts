import { ARTICLES } from "./academy-articles";

/** The two languages every example is written in. */
export const LANGUAGES = ["cpp", "python"] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_LABEL: Record<Language, string> = {
  cpp: "c++",
  python: "python",
};

/**
 * A written explanation of one Codeforces tag: what the technique is, how to
 * recognise it in a statement, and a worked example with code.
 *
 * The quiz asks "which tag is this?"; the academy is the other half — once you
 * have seen the tag, this is where you learn what it actually means.
 */
export type Article = {
  /** Exact tag string as it appears in `public.problems.tags`. */
  tag: string;
  /** One line for the index page. */
  blurb: string;
  /** What the technique is, in prose. */
  idea: string[];
  /** Signals in a problem statement that point at this tag. */
  spot: string[];
  example: {
    title: string;
    /** What the code below is doing and why; true of both languages. */
    explain: string;
    code: Record<Language, string>;
  };
  complexity: string;
  pitfalls: string[];
};

/** URL-safe form of a tag, e.g. `"dfs and similar"` -> `"dfs-and-similar"`. */
export function tagSlug(tag: string): string {
  return tag.replace(/[^a-z0-9]+/g, "-");
}

/**
 * Every tag, alphabetically. This is also the reading order the prev/next
 * controls walk: the frequency order `TAG_PRIORITY` uses is a quiz-grading
 * artefact and would read as random on a page you browse.
 */
export const ACADEMY_INDEX: readonly Article[] = [...ARTICLES].sort((a, b) =>
  a.tag.localeCompare(b.tag),
);

const POSITION = new Map(ACADEMY_INDEX.map((article, i) => [tagSlug(article.tag), i]));

export function findArticle(slug: string): Article | undefined {
  const i = POSITION.get(slug);
  return i === undefined ? undefined : ACADEMY_INDEX[i];
}

/** The articles either side of this one in reading order; null at the ends. */
export function neighbours(slug: string): {
  prev: Article | null;
  next: Article | null;
} {
  const i = POSITION.get(slug);
  if (i === undefined) return { prev: null, next: null };
  return {
    prev: i > 0 ? ACADEMY_INDEX[i - 1] : null,
    next: i < ACADEMY_INDEX.length - 1 ? ACADEMY_INDEX[i + 1] : null,
  };
}

/**
 * The next article not yet completed, searched forwards from `slug` and
 * wrapping around, so finishing one article always points at something new.
 * Null once everything is done (or when `slug` is the only one left).
 */
export function nextUnread(slug: string, completed: ReadonlySet<string>): Article | null {
  const start = POSITION.get(slug) ?? -1;
  for (let step = 1; step <= ACADEMY_INDEX.length; ++step) {
    const article = ACADEMY_INDEX[(start + step) % ACADEMY_INDEX.length];
    if (article.tag !== ACADEMY_INDEX[start]?.tag && !completed.has(article.tag)) return article;
  }
  return null;
}
