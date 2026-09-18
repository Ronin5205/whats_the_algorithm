import { Link } from "react-router-dom";
import { tagSlug } from "../lib/academy";
import { useHotkeys } from "../lib/hotkeys";
import { SaveNote } from "./SaveNote";
import { problemUrl, type Question } from "../lib/quiz";

type Props = {
  questions: Question[];
  answers: (string | null)[];
  onRestart: () => void;
};

/** A word on the scoreline, so the result screen reads like a person wrote it. */
function remark(percent: number): string {
  if (percent === 100) return "flawless. suspicious, even.";
  if (percent >= 80) return "you know your stuff.";
  if (percent >= 60) return "solid showing.";
  if (percent >= 40) return "not bad \u2014 the tags are sneaky.";
  return "rough round. they get easier, honest.";
}

export function ResultScreen({ questions, answers, onRestart }: Props) {
  const score = questions.filter((q, i) => answers[i] === q.answer).length;
  const percent = Math.round((score / questions.length) * 100);

  useHotkeys([
    { keys: "Enter", label: "play another round", group: "your result", run: onRestart },
    { keys: "r", label: "play another round", group: "your result", run: onRestart },
  ]);

  return (
    <div className="mx-auto flex page-fill max-w-2xl pr-5">
      <div className="notebook-margin flex-1 space-y-10 py-14 pl-8 sm:pl-10">
        <header className="space-y-2">
          <div className="flex items-baseline gap-5">
            <p className="text-5xl font-bold text-accent">{percent}%</p>
            <p className="text-base text-sub">
              you got <span className="text-text">{score}</span> of {questions.length}
            </p>
          </div>
          <p className="text-base text-plum">{remark(percent)}</p>
        </header>

        <ol className="divide-y divide-line border-y border-line">
          {questions.map((question, i) => {
            const given = answers[i];
            const correct = given === question.answer;
            return (
              <li key={question.problem.id} className="flex gap-4 py-4 text-base">
                <span aria-hidden className="mt-0.5 shrink-0 text-base leading-7">
                  {correct ? "✅" : "❌"}
                </span>
                <span className="sr-only">{correct ? "correct" : "missed"}</span>
                <div className="min-w-0 flex-1">
                  <a
                    href={problemUrl(question.problem)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-text underline-offset-4 transition-colors hover:text-iris hover:underline"
                  >
                    {question.problem.id}. {question.problem.title}
                  </a>
                  <p className="mt-1 text-sm text-sub">
                    <Link
                      to={`/academy/${tagSlug(question.answer)}`}
                      className={`underline-offset-4 hover:underline ${correct ? "text-ok" : "text-err"}`}
                    >
                      {question.answer}
                    </Link>
                    {!correct && <> &middot; you said {given ?? "nothing"}</>}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onRestart}
            className="cursor-pointer rounded bg-surface px-8 py-3.5 text-base font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.98]"
          >
            go again
          </button>
          <p className="font-mono text-xs text-sub/70">enter ↵</p>
        </div>

        <SaveNote questions={questions} answers={answers} />
      </div>
    </div>
  );
}
