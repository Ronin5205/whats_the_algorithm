import { useState } from "react";
import { QuestionCard } from "../components/QuestionCard";
import { ResultScreen } from "../components/ResultScreen";
import { StartScreen } from "../components/StartScreen";
import { buildQuestions, type Question, type RoundLength } from "../lib/quiz";
import { fetchRandomProblems } from "../lib/supabase";

type Round = { questions: Question[]; answers: (string | null)[]; index: number };

export default function Quiz() {
  const [length, setLength] = useState<RoundLength>(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [finished, setFinished] = useState(false);

  async function start() {
    setLoading(true);
    setError(null);
    try {
      // Over-fetch slightly so the round still fills if a row fails the
      // eligibility check that the RPC is already supposed to enforce.
      const problems = await fetchRandomProblems(Math.min(length + 5, 50));
      const questions = buildQuestions(problems, length);
      if (questions.length < length) {
        throw new Error(`Only ${questions.length} usable problems came back; try again.`);
      }
      setRound({ questions, answers: questions.map(() => null), index: 0 });
      setFinished(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }

  function select(option: string) {
    setRound((current) => {
      if (!current || current.answers[current.index] !== null) return current;
      const answers = [...current.answers];
      answers[current.index] = option;
      return { ...current, answers };
    });
  }

  function next() {
    setRound((current) => {
      if (!current) return current;
      if (current.index + 1 === current.questions.length) {
        setFinished(true);
        return current;
      }
      return { ...current, index: current.index + 1 };
    });
  }

  if (!round) {
    return (
      <StartScreen
        length={length}
        onLengthChange={setLength}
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
