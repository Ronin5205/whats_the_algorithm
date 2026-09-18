import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { useAuth } from "../lib/auth";
import { START_ELO } from "../lib/elo";
import { fetchLeaderboard, type LeaderboardRow } from "../lib/leaderboard";

/**
 * The top three get a colour off the highlighter set rather than a medal
 * glyph, which would be the one loud thing on an otherwise muted page.
 */
function rankTone(rank: number): string {
  if (rank === 1) return "text-sand";
  if (rank === 2) return "text-iris";
  if (rank === 3) return "text-plum";
  return "text-sub";
}

function accuracy({ correct, answered }: LeaderboardRow): number {
  return answered === 0 ? 0 : Math.round((correct / answered) * 100);
}

function Row({ row, isYou }: { row: LeaderboardRow; isYou: boolean }) {
  return (
    <li
      className={`flex items-center gap-4 rounded-2xl border px-4 py-3 sm:px-5 ${
        isYou ? "border-accent/40 bg-accent-soft" : "border-line bg-surface/60"
      }`}
    >
      <span
        className={`w-8 shrink-0 text-right text-lg font-bold tabular-nums sm:w-10 sm:text-xl ${rankTone(
          row.rank,
        )}`}
      >
        {row.rank}
      </span>

      <Avatar id={row.user_id} name={row.display_name} url={row.avatar_url} size={36} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-text">
          {row.display_name}
          {isYou && <span className="ml-2 text-xs tracking-widest text-accent uppercase">you</span>}
        </p>
        <p className="mt-0.5 truncate text-xs tabular-nums text-sub">
          {accuracy(row)}% of {row.answered} guesses
        </p>
      </div>

      <span className="shrink-0 text-xl font-bold tabular-nums text-bright sm:text-2xl">
        {row.elo}
      </span>
    </li>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchLeaderboard()
      .then((next) => {
        if (!cancelled) setRows(next);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // The board is capped, so someone outside it still gets their own standing
  // pinned underneath rather than nothing at all.
  const you = rows?.find((row) => row.user_id === user?.id) ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-5 py-14 sm:px-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-bright">leaderboard</h1>
        <p className="max-w-xl text-base text-sub">
          everyone who has guessed at a rated problem, by elo. each problem you answer is an
          opponent rated at its own codeforces difficulty &mdash; naming the tag of a 2400 is worth
          more than naming the tag of an 800. everyone starts at {START_ELO}.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-2xl border border-err/40 px-5 py-4 text-sm text-err">
          {error}
        </p>
      )}

      {rows === null && !error && <p className="text-sm text-sub">loading&hellip;</p>}

      {rows !== null && rows.length === 0 && (
        <p className="text-sm text-sub">
          nobody is on the board yet &mdash;{" "}
          <Link to="/" className="text-iris underline-offset-4 hover:underline">
            play the first round
          </Link>
          .
        </p>
      )}

      {rows !== null && rows.length > 0 && (
        <>
          <ol className="space-y-2">
            {rows.map((row) => (
              <Row key={row.user_id} row={row} isYou={row.user_id === user?.id} />
            ))}
          </ol>

          {you === null && (
            <p className="text-sm text-sub">
              you are not on the board yet &mdash; it takes one guess at a rated problem. your own
              number is on your{" "}
              <Link to="/dashboard" className="text-iris underline-offset-4 hover:underline">
                dashboard
              </Link>
              .
            </p>
          )}
        </>
      )}
    </div>
  );
}
