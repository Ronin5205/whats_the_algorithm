import { problemUrl, type Question } from "../lib/quiz";

type Props = {
  questions: Question[];
  answers: (string | null)[];
  onRestart: () => void;
};

export function ResultScreen({ questions, answers, onRestart }: Props) {
  const score = questions.filter((q, i) => answers[i] === q.answer).length;
  const percent = Math.round((score / questions.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-10">
      <header className="flex items-baseline gap-4">
        <p className="text-4xl font-bold text-accent">{percent}%</p>
        <p className="text-sm text-sub">
          {score} of {questions.length} correct
        </p>
      </header>

      <ol className="divide-y divide-line border-y border-line">
        {questions.map((question, i) => {
          const given = answers[i];
          const correct = given === question.answer;
          return (
            <li key={question.problem.id} className="flex gap-3 py-2.5 text-sm">
              <span
                aria-hidden
                className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${correct ? "bg-ok" : "bg-err"}`}
              />
              <div className="min-w-0 flex-1">
                <a
                  href={problemUrl(question.problem)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-text underline-offset-4 transition-colors hover:text-accent hover:underline"
                >
                  {question.problem.id}. {question.problem.title}
                </a>
                <p className="mt-0.5 text-xs text-sub">
                  <span className={correct ? "text-ok" : "text-err"}>{question.answer}</span>
                  {!correct && <> &middot; you chose {given ?? "nothing"}</>}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={onRestart}
        className="rounded bg-surface px-6 py-2.5 text-sm font-medium text-text transition-colors hover:bg-accent hover:text-bg"
      >
        play again
      </button>
    </div>
  );
}
