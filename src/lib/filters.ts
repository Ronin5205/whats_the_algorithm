/** What a round is drawn from. Templates are presets over this shape. */
export type QuizFilters = {
  /** A problem must carry at least one of these tags (empty = any). */
  include: string[];
  /** A problem carrying any of these is excluded. */
  exclude: string[];
  ratingMin: number | null;
  ratingMax: number | null;
  length: number;
  /**
   * Problem ids chosen by hand. These are pinned to the front of the round and
   * bypass the filters entirely -- the escape hatch behind "pick specific
   * problems", not the normal way to build a round.
   */
  pinned: string[];
};

export const MIN_LENGTH = 5;
export const MAX_LENGTH = 50;

/**
 * Fewer than this many include tags (but more than zero) makes a round's
 * answer nearly the same tag every question -- narrow the pool that far and
 * the quiz stops asking anything. Zero tags ("anything goes") is exempt: the
 * whole vocabulary is variety enough on its own.
 */
export const MIN_INCLUDE_TAGS = 4;

/** Whether a filter set's tag selection is wide enough to quiz well. */
export function hasEnoughTags(filters: QuizFilters): boolean {
  return filters.include.length === 0 || filters.include.length >= MIN_INCLUDE_TAGS;
}

/** Codeforces' own range, give or take; used to clamp the range inputs. */
export const MIN_RATING = 800;
export const MAX_RATING = 3500;

export const DEFAULT_FILTERS: QuizFilters = {
  include: [],
  exclude: [],
  ratingMin: null,
  ratingMax: null,
  length: 10,
  pinned: [],
};

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** Human summary of a filter set, for the start screen and the builder. */
export function describeFilters(filters: QuizFilters): string {
  const parts: string[] = [];
  if (filters.include.length > 0) parts.push(filters.include.join(" / "));
  if (filters.exclude.length > 0) parts.push(`no ${filters.exclude.join(" / ")}`);
  if (filters.ratingMin !== null && filters.ratingMax !== null) {
    parts.push(`${filters.ratingMin}–${filters.ratingMax}`);
  } else if (filters.ratingMin !== null) {
    parts.push(`${filters.ratingMin}+`);
  } else if (filters.ratingMax !== null) {
    parts.push(`up to ${filters.ratingMax}`);
  }
  if (filters.pinned.length > 0) {
    parts.push(`${filters.pinned.length} hand-picked`);
  }
  return parts.length === 0 ? "anything goes" : parts.join(" · ");
}
