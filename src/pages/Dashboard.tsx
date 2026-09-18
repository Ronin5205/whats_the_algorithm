import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AvatarField } from "../components/AvatarField";
import { DisplayNameField } from "../components/DisplayNameField";
import { tagSlug } from "../lib/academy";
import { useAuth } from "../lib/auth";
import { START_ELO, computeElo, eloSeries } from "../lib/elo";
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

/** How many tags each side of the breakdown shows before the rest is folded away. */
const TAG_LIMIT = 5;

function percent(correct: number, asked: number): number {
  return asked === 0 ? 0 : Math.round((correct / asked) * 100);
}

/**
 * One colour per accuracy band, so the grid says where to look before anything
 * is read: clay for what is going badly, sand for shaky, sage for solid.
 */
function band(pct: number): { text: string; bar: string } {
  if (pct < 50) return { text: "text-err", bar: "bg-err" };
  if (pct < 75) return { text: "text-sand", bar: "bg-sand" };
  return { text: "text-accent", bar: "bg-accent" };
}

/** A bento tile. `span` is its footprint on the 6-column desktop grid. */
function Card({
  span,
  accent = false,
  className = "",
  children,
}: {
  span: string;
  accent?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border p-5 ${span} ${
        accent ? "border-accent/40 bg-accent-soft" : "border-line bg-surface/60"
      } ${className}`}
    >
      {children}
    </section>
  );
}

function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-xs tracking-widest text-sub uppercase">{children}</h2>;
}

/** The shape of the climb, drawn from the rating after every rated guess. */
function Sparkline({ series }: { series: number[] }) {
  if (series.length < 2) return null;
  const low = Math.min(...series);
  const high = Math.max(...series);
  const span = high - low || 1;
  const points = series
    .map((value, i) => {
      const x = (i / (series.length - 1)) * 100;
      const y = 30 - ((value - low) / span) * 28;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden className="mt-4 h-16 w-full">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="text-accent"
      />
    </svg>
  );
}

function Meter({ pct, label, tone }: { pct: number; label: string; tone: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-bg">
      <div
        className={`h-full rounded-full ${tone}`}
        style={{ width: `${pct}%` }}
        role="meter"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      />
    </div>
  );
}

function TagRow({ tag, asked, correct }: TagAccuracy) {
  const pct = percent(correct, asked);
  // A tag seen once or twice gets no colour: the reading isn't earned yet.
  const tone = asked < MIN_SAMPLE ? { text: "text-sub", bar: "bg-sub/50" } : band(pct);
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <Link
          to={`/academy/${tagSlug(tag)}`}
          className="truncate text-text underline-offset-4 transition-colors hover:text-iris hover:underline"
        >
          {tag}
        </Link>
        <span className={`shrink-0 tabular-nums ${tone.text}`}>
          {pct}%
          <span className="ml-2 text-xs text-sub">
            {correct}/{asked}
          </span>
        </span>
      </div>
      <Meter pct={pct} tone={tone.bar} label={`${tag} accuracy`} />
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
  const series = log === null ? [] : eloSeries(log);
  const elo = log === null ? null : computeElo(log);
  const drift = elo === null ? 0 : elo - START_ELO;
  const accuracy = percent(correct, answered);

  // Worst first — the point of the breakdown is what to go and study — but a
  // tag you have only seen once or twice is ranked below the well-sampled ones
  // rather than hidden, so the section isn't empty after your first round.
  const ranked = [...(tags ?? [])].sort((a, b) => {
    const thin = Number(a.asked < MIN_SAMPLE) - Number(b.asked < MIN_SAMPLE);
    return thin !== 0 ? thin : percent(a.correct, a.asked) - percent(b.correct, b.asked);
  });
  const weakest = ranked.slice(0, TAG_LIMIT);
  // Strongest reads the same ranking from the other end, minus anything already
  // shown as weak, so a short history doesn't list one tag on both sides.
  const strongest = ranked
    .filter((tag) => tag.asked >= MIN_SAMPLE && !weakest.includes(tag))
    .slice(-TAG_LIMIT)
    .reverse();

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      {error && (
        <p role="alert" className="mb-4 rounded-2xl border border-err/40 px-5 py-4 text-sm text-err">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
        {/* who you are */}
        <Card span="col-span-2" className="flex flex-col justify-between gap-5">
          <div className="min-w-0">
            <DisplayNameField />
            <p className="truncate text-sm text-sub">{user?.email}</p>
          </div>
          <AvatarField />
        </Card>

        {/* the headline number, and the only tile carrying the accent */}
        <Card span="col-span-2 lg:col-span-4" accent>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle>elo</CardTitle>
              <p className="mt-2 text-5xl font-bold tabular-nums text-accent sm:text-6xl">
                {elo === null ? "—" : elo}
              </p>
            </div>
            {elo !== null && (
              <p className={`text-sm tabular-nums ${drift < 0 ? "text-err" : "text-accent"}`}>
                {drift < 0 ? "−" : "+"}
                {Math.abs(drift)}
                <span className="ml-2 text-sub">vs {START_ELO}</span>
              </p>
            )}
          </div>
          <Sparkline series={series} />
        </Card>

        {/* lifetime accuracy, banded */}
        <Card span="col-span-2">
          <CardTitle>accuracy</CardTitle>
          <p className={`mt-2 text-4xl font-bold tabular-nums ${band(accuracy).text}`}>
            {accuracy}%
          </p>
          <div className="mt-4">
            <Meter pct={accuracy} tone={band(accuracy).bar} label="overall accuracy" />
          </div>
          <p className="mt-2 text-xs tabular-nums text-sub">
            {correct} right of {answered}
          </p>
        </Card>

        <Card span="col-span-1" className="flex flex-col justify-end">
          <p className="text-3xl font-bold tabular-nums text-bright">{rounds?.length ?? 0}</p>
          <p className="mt-1 truncate text-xs tracking-widest text-sub uppercase">rounds</p>
        </Card>

        <Card span="col-span-1" className="flex flex-col justify-end">
          <p className="text-3xl font-bold tabular-nums text-bright">{answered}</p>
          <p className="mt-1 truncate text-xs tracking-widest text-sub uppercase">guesses</p>
        </Card>

        {/* recent rounds, tall so it sits beside the counters instead of under them */}
        <Card span="col-span-2 lg:row-span-2" className="space-y-4">
          <CardTitle>recent rounds</CardTitle>
          {rounds && rounds.length > 0 ? (
            <ol className="space-y-2.5">
              {rounds.slice(0, 8).map((round) => {
                const pct = percent(round.score, round.length);
                return (
                  <li key={round.id} className="flex items-center gap-3 text-sm">
                    <time dateTime={round.created_at} className="w-14 shrink-0 text-xs text-sub">
                      {new Date(round.created_at).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                      })}
                    </time>
                    <div className="min-w-0 flex-1">
                      <Meter pct={pct} tone={band(pct).bar} label={`round score ${pct}%`} />
                    </div>
                    <span className="shrink-0 tabular-nums text-text">
                      {round.score}
                      <span className="text-sub">/{round.length}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-sub">
              nothing yet &mdash;{" "}
              <Link to="/" className="text-iris underline-offset-4 hover:underline">
                play a round
              </Link>
              .
            </p>
          )}
        </Card>

        {/* what to go and study */}
        <Card span="col-span-2">
          <div className="flex items-baseline justify-between gap-3">
            <CardTitle>weakest tags</CardTitle>
            <Link to="/academy" className="text-xs text-iris underline-offset-4 hover:underline">
              academy
            </Link>
          </div>
          {weakest.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {weakest.map((tag) => (
                <TagRow key={tag.tag} {...tag} />
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-sub">play a round to fill this in.</p>
          )}
        </Card>

        <Card span="col-span-2">
          <CardTitle>strongest tags</CardTitle>
          {strongest.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {strongest.map((tag) => (
                <TagRow key={tag.tag} {...tag} />
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-sub">
              a tag needs {MIN_SAMPLE} guesses before it counts as solid.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
