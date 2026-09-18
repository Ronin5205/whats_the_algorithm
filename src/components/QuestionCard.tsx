import { useHotkeys } from "../lib/hotkeys";
import { problemUrl, type Question } from "../lib/quiz";
import { ProblemIO, ProblemStatement } from "./ProblemStatement";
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

  useHotkeys([
    // Numbers answer while the question is open; enter moves on once it isn't.
    ...options.map((option, position) => ({
      keys: String(position + 1),
      label: `answer "${option}"`,
      group: "this question",
      run: () => onSelect(option),
      enabled: !answered,
    })),
    {
      keys: "Enter",
      label: isLast ? "see how you did" : "next question",
      group: "this question",
      run: onNext,
      enabled: answered,
    },
    {
      keys: "o",
      label: "open this problem on codeforces",
      group: "this question",
      run: () => window.open(problemUrl(problem), "_blank", "noopener,noreferrer"),
      enabled: answered,
    },
  ]);

  /** Slot at the head of each option: its number to press, then the verdict. */
  function optionMark(option: string, position: number): string {
    if (!answered) return String(position + 1);
    if (option === answer) return "✅";
    if (option === selected) return "❌";
    return "";
  }

  function optionClass(option: string): string {
    if (!answered)
      return "cursor-pointer border-line text-text hover:-translate-y-px hover:border-accent hover:text-accent active:translate-y-0 active:scale-[0.99]";
    if (option === answer) return "border-ok bg-accent-soft text-ok";
    if (option === selected) return "border-err text-err";
    return "border-line/50 text-sub";
  }

  return (
    <div className="w-full px-5 py-8 sm:px-8 xl:px-12">
      <header className="mb-6 space-y-2.5">
        <div className="flex items-baseline justify-between text-sm text-sub">
          <span>
            problem <span className="text-plum">{index + 1}</span> of {total}
          </span>
          <span>
            <span className="text-accent">{score}</span> right so far
          </span>
        </div>
        <div
          className="h-1 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={total}
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </header>

      {/* Bento spread: narrative, I/O contract and the answer panel each get
          their own tile so the page fills the window instead of sitting in a
          centred column. */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_minmax(0,26rem)] xl:items-start">
        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <ProblemStatement problem={problem} />
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <ProblemIO problem={problem} />
        </div>

        <div className="flex flex-col gap-6 xl:sticky xl:top-8">
          <section className="space-y-4 rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-sm text-sub">
                so &mdash; <span className="text-plum">what cracks it?</span>
              </h3>
              <p className="shrink-0 font-mono text-xs text-sub/70">
                {answered ? "enter ↵" : `press 1–${options.length}`}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {options.map((option, position) => (
                <button
                  key={option}
                  type="button"
                  disabled={answered}
                  onClick={() => onSelect(option)}
                  className={`flex items-center gap-3 rounded border px-4 py-3.5 text-left text-base leading-snug transition disabled:cursor-default ${optionClass(option)}`}
                >
                  <span
                    aria-hidden
                    className="w-6 shrink-0 text-center font-mono text-sm text-sub"
                  >
                    {optionMark(option, position)}
                  </span>
                  <span className="flex-1">{option}</span>
                </button>
              ))}
            </div>
          </section>

          {answered && (
            <section
              aria-live="polite"
              className={`pop-in space-y-5 rounded-2xl border-t-2 bg-surface p-7 text-base shadow-lg shadow-black/30 ${
                correct ? "border-ok" : "border-err"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <p className={`text-lg font-medium ${correct ? "text-ok" : "text-err"}`}>
                  {correct ? "nailed it" : "nope"}
                </p>
                <button
                  type="button"
                  onClick={onNext}
                  className="shrink-0 cursor-pointer rounded bg-bg px-5 py-2.5 text-sm font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.97]"
                >
                  {isLast ? "how'd i do?" : "next one →"}
                </button>
              </div>

              {!correct && (
                <p className="text-text">
                  it was <span className="font-medium text-ok">{answer}</span>.
                </p>
              )}

              <div className="space-y-2.5">
                <h4 className="text-xs lowercase tracking-wide text-sub">tagged with</h4>
                <ul className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <li
                      key={tag}
                      className={`rounded-full border px-3 py-1 text-sm ${
                        tag === answer ? "border-ok text-ok" : "border-plum/40 text-plum"
                      }`}
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>

              {problem.note && (
                <div className="space-y-2.5">
                  <h4 className="text-xs lowercase tracking-wide text-sub">the setter&apos;s note</h4>
                  <div className="prose-statement max-h-[26rem] space-y-4 overflow-y-auto pr-3 text-base leading-8 text-text">
                    <StatementText text={problem.note} />
                  </div>
                </div>
              )}

              <a
                href={problemUrl(problem)}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-sm text-iris underline underline-offset-4 transition-colors hover:text-accent"
              >
                go read {problem.id} on codeforces &rarr;
              </a>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
