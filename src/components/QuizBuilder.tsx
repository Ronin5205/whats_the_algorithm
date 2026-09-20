import {
  MAX_LENGTH,
  MAX_RATING,
  MIN_INCLUDE_TAGS,
  MIN_LENGTH,
  MIN_RATING,
  clamp,
  type QuizFilters,
} from "../lib/filters";
import { TAG_PRIORITY } from "../lib/tags";
import { ProblemPicker } from "./ProblemPicker";

type Props = {
  filters: QuizFilters;
  onChange: (filters: QuizFilters) => void;
};

type TagState = "off" | "include" | "exclude";

const TAG_CLASS: Record<TagState, string> = {
  off: "border-line text-sub hover:border-accent hover:text-text",
  include: "border-accent bg-accent-soft text-accent",
  exclude: "border-err text-err line-through",
};

/** Tags are listed most-common first here: those are the ones worth drilling. */
const TAGS = [...TAG_PRIORITY].reverse();

export function QuizBuilder({ filters, onChange }: Props) {
  function tagState(tag: string): TagState {
    if (filters.include.includes(tag)) return "include";
    if (filters.exclude.includes(tag)) return "exclude";
    return "off";
  }

  /** One control, three states: off -> only this -> never this -> off. */
  function cycleTag(tag: string) {
    const without = {
      include: filters.include.filter((other) => other !== tag),
      exclude: filters.exclude.filter((other) => other !== tag),
    };
    if (tagState(tag) === "off") {
      onChange({ ...filters, ...without, include: [...without.include, tag] });
    } else if (tagState(tag) === "include") {
      onChange({ ...filters, ...without, exclude: [...without.exclude, tag] });
    } else {
      onChange({ ...filters, ...without });
    }
  }

  type RatingKey = "ratingMin" | "ratingMax";

  /**
   * Unclamped while typing: clamping each keystroke turns "1400" into 800 after
   * the first digit and then 3500 after the second. The range is enforced on
   * blur (and by the input's own min/max) instead.
   */
  function setRating(key: RatingKey, raw: string) {
    const value = raw.trim() === "" ? Number.NaN : Number(raw);
    onChange({ ...filters, [key]: Number.isNaN(value) ? null : value });
  }

  function clampRating(key: RatingKey) {
    const value = filters[key];
    if (value === null) return;
    onChange({ ...filters, [key]: clamp(value, MIN_RATING, MAX_RATING) });
  }

  return (
    <div className="space-y-10">
      <fieldset className="space-y-3">
        <legend className="text-base text-sub">
          tags <span className="text-sm">click once to require, twice to rule out</span>
        </legend>
        <ul className="flex flex-wrap gap-2 pt-1">
          {TAGS.map((tag) => {
            const state = tagState(tag);
            return (
              <li key={tag}>
                <button
                  type="button"
                  onClick={() => cycleTag(tag)}
                  aria-pressed={state !== "off"}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition active:scale-95 ${TAG_CLASS[state]}`}
                >
                  {tag}
                </button>
              </li>
            );
          })}
        </ul>
        {filters.include.length > 0 && filters.include.length < MIN_INCLUDE_TAGS && (
          <p className="text-sm text-err">
            pick at least {MIN_INCLUDE_TAGS} ({MIN_INCLUDE_TAGS - filters.include.length} more) or
            clear them all &mdash; a couple of tags means the answer is nearly always the same one.
          </p>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-base text-sub">
          rating <span className="text-sm">leave blank for any, unrated included</span>
        </legend>
        <div className="flex items-center gap-3 pt-1">
          <input
            type="number"
            inputMode="numeric"
            value={filters.ratingMin ?? ""}
            min={MIN_RATING}
            max={MAX_RATING}
            step={100}
            aria-label="lowest rating"
            placeholder={String(MIN_RATING)}
            onChange={(event) => setRating("ratingMin", event.target.value)}
            onBlur={() => clampRating("ratingMin")}
            className="w-28 rounded border border-line bg-surface px-3 py-2 text-base text-text outline-none placeholder:text-sub focus:border-accent"
          />
          <span className="text-sub">to</span>
          <input
            type="number"
            inputMode="numeric"
            value={filters.ratingMax ?? ""}
            min={MIN_RATING}
            max={MAX_RATING}
            step={100}
            aria-label="highest rating"
            placeholder={String(MAX_RATING)}
            onChange={(event) => setRating("ratingMax", event.target.value)}
            onBlur={() => clampRating("ratingMax")}
            className="w-28 rounded border border-line bg-surface px-3 py-2 text-base text-text outline-none placeholder:text-sub focus:border-accent"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-base text-sub">
          how many <span className="text-sm">{filters.length}</span>
        </legend>
        <input
          type="range"
          value={filters.length}
          min={MIN_LENGTH}
          max={MAX_LENGTH}
          step={1}
          aria-label="questions in the round"
          onChange={(event) =>
            onChange({
              ...filters,
              length: clamp(Number(event.target.value), MIN_LENGTH, MAX_LENGTH),
            })
          }
          className="w-full accent-[var(--color-accent)]"
        />
      </fieldset>

      <details className="border-t border-line pt-5">
        <summary className="cursor-pointer text-base text-sub transition hover:text-text">
          pick specific problems
          {filters.pinned.length > 0 && (
            <span className="ml-3 text-sm text-accent">{filters.pinned.length} added</span>
          )}
        </summary>
        <div className="space-y-4 pt-5">
          <p className="text-sm text-sub">
            Only worth it when nothing above gets you the round you want &mdash; hand-picked
            problems ignore the filters and come back even if you&rsquo;ve already nailed them.
          </p>
          <ProblemPicker
            picked={filters.pinned}
            onChange={(pinned) => onChange({ ...filters, pinned })}
          />
        </div>
      </details>
    </div>
  );
}
