import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AvatarField } from "../components/AvatarField";
import { DisplayNameField } from "../components/DisplayNameField";
import { useAuth } from "../lib/auth";
import { computeElo } from "../lib/elo";
import {
  fetchAnswerLog,
  fetchRounds,
  fetchTagAccuracy,
  type AnswerLogEntry,
  type Round,
  type TagAccuracy,
} from "../lib/history";

/** Below this, one unlucky question would top the "weakest" list on its own. */
const MIN_SAMPLE = 3;

function percent(correct: number, asked: number): number {
  return asked === 0 ? 0 : Math.round((correct / asked) * 100);
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-3xl font-bold text-accent">{value}</p>
      <p className="mt-1 text-sm text-sub">{label}</p>
    </div>
  );
}

function TagRow({ tag, asked, correct }: TagAccuracy) {
  const pct = percent(correct, asked);
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="truncate text-text">{tag}</span>
        <span className="shrink-0 text-sub">
          {correct}/{asked} &middot; {pct}%
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${pct}%` }}
          role="meter"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${tag} accuracy`}
        />
      </div>
    </li>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [tags, setTags] = useState<TagAccuracy[] | null>(null);
  const [log, setLog] = useState<AnswerLogEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchRounds(), fetchTagAccuracy(), fetchAnswerLog()])
      .then(([nextRounds, nextTags, nextLog]) => {
        if (cancelled) return;
        setRounds(nextRounds);
        setTags(nextTags);
        setLog(nextLog);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Counted from the answer log rather than the rounds, which fetchRounds caps
  // at 20 -- these are lifetime totals.
  const answered = log?.length ?? 0;
  const correct = log?.filter((entry) => entry.correct).length ?? 0;
  const elo = log === null ? null : computeElo(log);

  // Worst first — the point of the breakdown is what to go and study — but a
  // tag you have only seen once or twice is ranked below the well-sampled ones
  // rather than hidden, so the section isn't empty after your first round.
  const ranked = [...(tags ?? [])].sort((a, b) => {
    const thin = Number(a.asked < MIN_SAMPLE) - Number(b.asked < MIN_SAMPLE);
    return thin !== 0 ? thin : percent(a.correct, a.asked) - percent(b.correct, b.asked);
  });

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
      <header className="space-y-6">
        <div className="min-w-0">
          <DisplayNameField />
          <p className="truncate text-sm text-sub">{user?.email}</p>
        </div>
        <AvatarField />
      </header>

      {error && (
        <p role="alert" className="mt-10 text-base text-err">
          {error}
        </p>
      )}

      <section className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Stat label="rounds" value={String(rounds?.length ?? 0)} />
        <Stat label="guesses" value={String(answered)} />
        {/* Elo needs at least one *rated* problem, so it can lag guesses. */}
        <Stat label="elo" value={elo === null ? "—" : String(elo)} />
        <Stat label="accuracy" value={`${percent(correct, answered)}%`} />
      </section>

      {rounds?.length === 0 && (
        <p className="mt-12 text-base text-sub">
          Nothing here yet &mdash;{" "}
          <Link to="/" className="text-iris underline-offset-4 hover:underline">
            play a round
          </Link>{" "}
          and it will show up.
        </p>
      )}

      {ranked.length > 0 && (
        <section className="mt-14 space-y-5">
          <h2 className="text-base text-bright">
            by <span className="text-plum">tag</span>
            <span className="ml-3 text-sm text-sub">weakest first</span>
          </h2>
          <ul className="space-y-4">
            {ranked.map((tag) => (
              <TagRow key={tag.tag} {...tag} />
            ))}
          </ul>
        </section>
      )}

      {rounds && rounds.length > 0 && (
        <section className="mt-14 space-y-5">
          <h2 className="text-base text-bright">recent rounds</h2>
          <ol className="divide-y divide-line border-y border-line">
            {rounds.map((round) => (
              <li key={round.id} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                <time dateTime={round.created_at} className="text-sub">
                  {new Date(round.created_at).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
                <span className="text-text">
                  {round.score}
                  <span className="text-sub">/{round.length}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
