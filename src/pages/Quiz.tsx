import { useCallback, useState } from "react";
import { QuestionCard } from "../components/QuestionCard";
import { ResultScreen } from "../components/ResultScreen";
import { StartScreen } from "../components/StartScreen";
import { type QuizFilters } from "../lib/filters";
import { buildQuestions, type Question } from "../lib/quiz";
import { useScrollTop } from "../lib/scroll";
import { fetchProblemsByIds, fetchQuizProblems, type Problem } from "../lib/supabase";
import { DEFAULT_TEMPLATE, type Template } from "../lib/templates";

type Round = { questions: Question[]; answers: (string | null)[]; index: number };

/** Server-side cap on one sample; see public.quiz_problems. */
const MAX_SAMPLE = 50;

export default function Quiz() {
  const [filters, setFilters] = useState<QuizFilters>(DEFAULT_TEMPLATE.filters);
  const [templateId, setTemplateId] = useState<string | null>(DEFAULT_TEMPLATE.id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [finished, setFinished] = useState(false);

  async function start() {
    setLoading(true);
    setError(null);
    try {
      // Hand-picked problems come first and don't count against the filters.
      const pinned = await fetchProblemsByIds(filters.pinned);
      const wanted = filters.length - pinned.length;
      let sampled: Problem[] = [];
      if (wanted > 0) {
        // Over-fetch slightly so the round still fills if a row fails the
        // eligibility check that the RPC is already supposed to enforce, or is
        // already pinned.
        sampled = await fetchQuizProblems(Math.min(wanted + 5, MAX_SAMPLE), filters);
      }
      const picked = new Set(pinned.map((problem) => problem.id));
      const problems = [...pinned, ...sampled.filter((problem) => !picked.has(problem.id))];

      // A round shorter than you asked for means the filtered pool is simply
      // that small, so play it rather than refusing: the score is out of what
      // you were actually asked.
      const questions = buildQuestions(problems, filters.length);
      if (questions.length === 0) {
        throw new Error("Nothing matches those filters — try loosening them.");
      }
      setRound({ questions, answers: questions.map(() => null), index: 0 });
      setFinished(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }

  function pickTemplate(template: Template) {
    setTemplateId(template.id);
    setFilters(template.filters);
  }

  function changeFilters(next: QuizFilters) {
    setTemplateId(null); // it's your round now, not the template's
    setFilters(next);
  }

  function select(option: string) {
    setRound((current) => {
      if (!current || current.answers[current.index] !== null) return current;
      const answers = [...current.answers];
      answers[current.index] = option;
      return { ...current, answers };
    });
  }

  // Deliberately not a functional update: a state updater must be pure, and
  // finishing the round is a second piece of state to set. React double-invokes
  // updaters in development, which made the old version set `finished` twice.
  const next = useCallback(() => {
    if (!round) return;
    if (round.index + 1 === round.questions.length) setFinished(true);
    else setRound({ ...round, index: round.index + 1 });
  }, [round]);

  // Each question replaces the page's content without a navigation, so nothing
  // else would return the reader to the top of the statement.
  useScrollTop(finished ? "result" : `${round?.questions[round.index]?.problem.id}`);

  if (!round) {
    return (
      <StartScreen
        filters={filters}
        templateId={templateId}
        onPickTemplate={pickTemplate}
        onFiltersChange={changeFilters}
        onStart={start}
        loading={loading}
        error={error}
      />
    );
  }

  if (finished) {
    return (
      <ResultScreen
        questions={round.questions}
        answers={round.answers}
        onRestart={() => setRound(null)}
      />
    );
  }

  const score = round.questions.filter((q, i) => round.answers[i] === q.answer).length;

  return (
    <QuestionCard
      question={round.questions[round.index]}
      index={round.index}
      total={round.questions.length}
      score={score}
      selected={round.answers[round.index]}
      onSelect={select}
      onNext={next}
      isLast={round.index + 1 === round.questions.length}
    />
  );
}
