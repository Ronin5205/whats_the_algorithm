import { problemUrl, type Question } from "../lib/quiz";
import { ProblemStatement } from "./ProblemStatement";
import { StatementText } from "./StatementText";

type Props = {
  question: Question;
  index: number;
  total: number;
  score: number;
  selected: string | null;
  onSelect: (option: string) => void;
  onNext: () => void;
  isLast: boolean;
};

export function QuestionCard({
  question,
  index,
  total,
  score,
  selected,
  onSelect,
  onNext,
  isLast,
}: Props) {
  const { problem, tags, answer, options } = question;
  const answered = selected !== null;
  const correct = selected === answer;

  function optionClass(option: string): string {
    if (!answered) return "border-line text-text hover:border-accent hover:text-accent";
    if (option === answer) return "border-ok bg-accent-soft text-ok";
    if (option === selected) return "border-err text-err";
    return "border-line/50 text-sub";
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-8">
      <header className="space-y-1.5">
        <div className="flex items-baseline justify-between text-xs text-sub">
          <span>
            <span className="text-accent">{index + 1}</span>/{total}
          </span>
          <span>
            score <span className="text-accent">{score}</span>/{index + (answered ? 1 : 0)}
          </span>
        </div>
        <div
          className="h-0.5 overflow-hidden bg-line"
          role="progressbar"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={total}
        >
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </header>

      <div className="rounded border border-line bg-surface/40 p-4 sm:p-5">
        <ProblemStatement problem={problem} />
      </div>

      <section className="space-y-2">
        <h3 className="text-xs text-sub">which technique solves this?</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => onSelect(option)}
              className={`rounded border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default ${optionClass(option)}`}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      {answered && (
        <section
          aria-live="polite"
          className={`space-y-3 border-l-2 pl-4 text-sm ${correct ? "border-ok" : "border-err"}`}
        >
          <p className={`font-medium ${correct ? "text-ok" : "text-err"}`}>
            {correct ? "correct" : `not quite \u2014 the answer is "${answer}".`}
          </p>
          <p className="text-xs text-sub">
            all tags: <span className="text-text">{tags.join(", ")}</span>
          </p>
          {problem.note && (
            <div className="space-y-1">
              <h4 className="text-[11px] lowercase tracking-wide text-sub">note</h4>
              <div className="prose-statement space-y-2 text-sm leading-relaxed text-text">
                <StatementText text={problem.note} />
              </div>
            </div>
          )}
          <a
            href={problemUrl(problem)}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs text-sub underline underline-offset-4 transition-colors hover:text-accent"
          >
            open {problem.id} on codeforces
          </a>
          <div>
            <button
              type="button"
              onClick={onNext}
              className="rounded bg-surface px-5 py-2 text-sm font-medium text-text transition-colors hover:bg-accent hover:text-bg"
            >
              {isLast ? "see results" : "next"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
