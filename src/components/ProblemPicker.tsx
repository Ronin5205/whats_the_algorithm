import { useEffect, useState } from "react";
import { searchProblems, type ProblemSummary } from "../lib/supabase";

type Props = {
  picked: string[];
  onChange: (picked: string[]) => void;
};

const DEBOUNCE_MS = 250;

/**
 * The escape hatch: type a problem id (or part of a title), pick from the
 * matches. Deliberately the least convenient way to build a round -- it lives
 * behind a collapsed disclosure in QuizBuilder, because a hand-listed round
 * can't be steered by tag, difficulty or what you've already answered.
 */
export function ProblemPicker({ picked, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProblemSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term === "") {
      setResults([]);
      setError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchProblems(term)
        .then((matches) => {
          if (cancelled) return;
          setResults(matches);
          setError(null);
        })
        .catch((cause: unknown) => {
          if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
        });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  function add(id: string) {
    if (!picked.includes(id)) onChange([...picked, id]);
    setQuery("");
  }

  return (
    <div className="space-y-4">
      <label className="block space-y-2">
        <span className="text-sm text-sub">problem id, or part of the title</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="1A"
          autoComplete="off"
          className="w-full rounded border border-line bg-surface px-3 py-2 text-base text-text outline-none placeholder:text-sub focus:border-accent"
        />
      </label>

      {error && (
        <p role="alert" className="text-sm text-err">
          {error}
        </p>
      )}

      {query.trim() !== "" && (
        <ul className="divide-y divide-line border-y border-line" aria-live="polite">
          {results.length === 0 && <li className="py-2 text-sm text-sub">nothing matches that.</li>}
          {results.map((problem) => (
            <li key={problem.id}>
              <button
                type="button"
                onClick={() => add(problem.id)}
                disabled={picked.includes(problem.id)}
                className="flex w-full cursor-pointer items-baseline gap-3 py-2 text-left text-sm transition hover:text-accent disabled:cursor-default disabled:text-sub disabled:hover:text-sub"
              >
                <span className="shrink-0 text-sub">{problem.id}</span>
                <span className="min-w-0 flex-1 truncate text-text">{problem.title}</span>
                <span className="shrink-0 text-sub">
                  {picked.includes(problem.id) ? "added" : (problem.rating ?? "—")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {picked.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(picked.filter((other) => other !== id))}
                aria-label={`remove ${id}`}
                className="cursor-pointer rounded-full border border-accent px-3 py-1 text-sm text-accent transition hover:border-err hover:text-err"
              >
                {id} &times;
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
