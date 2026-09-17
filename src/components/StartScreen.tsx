import { ROUND_LENGTHS, type RoundLength } from "../lib/quiz";

type Props = {
  length: RoundLength;
  onLengthChange: (length: RoundLength) => void;
  onStart: () => void;
  loading: boolean;
  error: string | null;
};

export function StartScreen({ length, onLengthChange, onStart, loading, error }: Props) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-10 px-5 py-12">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight text-bright">
          what&apos;s the <span className="text-accent">algorithm</span>?
        </h1>
        <p className="text-sm leading-relaxed text-sub">
          Read a real Codeforces problem and guess the technique that solves it. Answers come from
          the problem&apos;s own tags &mdash; the most specific one wins.
        </p>
      </header>

      <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <legend className="float-left mr-5 text-sub">questions</legend>
        {ROUND_LENGTHS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === length}
            onClick={() => onLengthChange(option)}
            className={`transition-colors ${
              option === length ? "text-accent" : "text-sub hover:text-text"
            }`}
          >
            {option}
          </button>
        ))}
      </fieldset>

      <div>
        <button
          type="button"
          onClick={onStart}
          disabled={loading}
          className="rounded bg-surface px-6 py-2.5 text-sm font-medium text-text transition-colors hover:bg-accent hover:text-bg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text"
        >
          {loading ? "loading\u2026" : "start"}
        </button>
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-err pl-3 text-sm text-err">
          {error}
        </p>
      )}
    </div>
  );
}
