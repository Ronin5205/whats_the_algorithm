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
    <div className="mx-auto flex min-h-dvh max-w-xl pr-5">
      <div className="notebook-margin flex flex-1 flex-col justify-center gap-12 py-16 pl-8 sm:pl-10">
        <header className="space-y-5">
          <h1 className="text-3xl font-bold tracking-tight text-bright sm:text-4xl">
            what&apos;s the <span className="text-accent">algorithm</span>?
          </h1>
          <p className="text-[1.0625rem] leading-8 text-sub">
            Real Codeforces problems, one question each: what actually cracks it? The answer is
            whatever the setters <span className="text-plum">tagged</span> it with &mdash; the most
            specific tag wins.
          </p>
        </header>

        <fieldset className="flex flex-wrap items-center gap-x-7 gap-y-3 text-lg">
          <legend className="float-left mr-7 text-base text-sub">how many?</legend>
          {ROUND_LENGTHS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === length}
              onClick={() => onLengthChange(option)}
              className={`cursor-pointer transition active:scale-95 ${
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
            className="cursor-pointer rounded bg-surface px-8 py-3.5 text-base font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.98] disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text"
          >
            {loading ? "digging some up\u2026" : "let\u2019s go"}
          </button>
        </div>

        {error && (
          <p role="alert" className="text-base text-err">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
