import { useCallback, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ACADEMY_INDEX,
  findArticle,
  LANGUAGE_LABEL,
  LANGUAGES,
  neighbours,
  nextUnread,
  tagSlug,
  type Article,
  type Language,
} from "../lib/academy";
import { CodeBlock } from "../components/CodeBlock";
import { useAcademyProgress, type AcademyProgress } from "../lib/academy-progress";
import { usePracticeProblems } from "../lib/academy-practice";
import { useHotkeys } from "../lib/hotkeys";
import { problemUrl } from "../lib/quiz";
import { useScrollTop } from "../lib/scroll";

const LANGUAGE_KEY = "academy-language";

/**
 * Which language the examples are shown in. A per-viewer convenience, so it
 * lives in localStorage — which can throw or come back empty in a private
 * window, hence the guards.
 */
function useLanguage(): [Language, (next: Language) => void] {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      return LANGUAGES.includes(saved as Language) ? (saved as Language) : "cpp";
    } catch {
      return "cpp";
    }
  });

  const choose = useCallback((next: Language) => {
    setLanguage(next);
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // A viewer who blocks storage just gets the default again next time.
    }
  }, []);

  return [language, choose];
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="space-y-2">
      <p className="text-sm text-sub">
        <span className="text-accent">{done}</span> of {total} read &middot; {pct}%
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-accent transition-[width]"
          style={{ width: `${pct}%` }}
          role="meter"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="academy progress"
        />
      </div>
    </div>
  );
}

/** The index: every tag the quiz can ask about, as a card you can click into. */
export default function Academy() {
  const { completed, canTrack, error } = useAcademyProgress();

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-5 py-14 sm:px-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-bright">academy</h1>
        <p className="max-w-2xl text-base text-sub">
          the quiz asks which tag a problem carries. this is the other half &mdash; what each of the{" "}
          {ACADEMY_INDEX.length} tags actually means, how to spot it in a statement, and code that
          does it, in c++ or python.
        </p>
        {canTrack ? (
          <div className="max-w-sm pt-2">
            <ProgressBar done={completed.size} total={ACADEMY_INDEX.length} />
          </div>
        ) : (
          <p className="pt-2 text-sm text-sub">
            <Link to="/login" className="text-iris underline-offset-4 hover:underline">
              sign in
            </Link>{" "}
            to keep track of which ones you have read.
          </p>
        )}
        {error && <p className="text-sm text-err">{error}</p>}
      </header>

      <ul className="flex flex-wrap gap-4">
        {ACADEMY_INDEX.map((article) => {
          const done = completed.has(article.tag);
          return (
            <li key={article.tag} className="flex min-w-60 grow basis-72">
              <Link
                to={`/academy/${tagSlug(article.tag)}`}
                aria-label={done ? `${article.tag} (read)` : article.tag}
                className={`group flex w-full flex-col gap-2 rounded-lg border p-4 transition-colors ${
                  done
                    ? "border-accent/40 bg-accent-soft hover:border-accent"
                    : "border-line bg-surface hover:border-sub"
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span
                    className={`text-base transition-colors ${
                      done ? "text-accent" : "text-text group-hover:text-accent"
                    }`}
                  >
                    {article.tag}
                  </span>
                  {done && (
                    <span aria-hidden className="shrink-0 text-sm text-accent">
                      ✓
                    </span>
                  )}
                </div>
                <span className="text-sm leading-6 text-sub">{article.blurb}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm tracking-wide text-sub uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-2 text-base text-text">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="text-accent">
            &middot;
          </span>
          <span className="min-w-0 flex-1">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The tag's practice problems, low to high rating, linking straight to
 * Codeforces. Each is picked (server-side) to carry as few other tags as
 * possible, so the technique is what stands out in it rather than one of
 * several.
 */
function Practice({ tag }: { tag: string }) {
  const { problems, loading, error } = usePracticeProblems(tag);

  if (error) {
    return (
      <Section title="practice these">
        <p className="text-sm text-err">{error}</p>
      </Section>
    );
  }
  if (!loading && problems.length === 0) return null;

  return (
    <Section title="practice these">
      {loading ? (
        <p className="text-sm text-sub">loading&hellip;</p>
      ) : (
        <ul className="space-y-2.5">
          {problems.map((problem) => (
            <li key={problem.id}>
              <a
                href={problemUrl(problem)}
                target="_blank"
                rel="noreferrer"
                className="flex items-baseline justify-between gap-3 text-sm text-text transition-colors hover:text-accent"
              >
                <span className="min-w-0 flex-1 truncate">
                  {problem.id} &middot; {problem.title}
                </span>
                <span className="shrink-0 text-sub">{problem.rating}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Same algorithm, two languages; the prose above it describes both. */
function Example({
  article,
  language,
  setLanguage,
}: {
  article: Article;
  language: Language;
  setLanguage: (next: Language) => void;
}) {
  return (
    <Section title={`example — ${article.example.title}`}>
      <p className="prose-statement max-w-3xl text-base leading-7 text-text">
        {article.example.explain}
      </p>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div
          role="tablist"
          aria-label="example language"
          className="flex gap-1 border-b border-line px-2 py-2"
        >
          {LANGUAGES.map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={language === option}
              onClick={() => setLanguage(option)}
              className={`cursor-pointer rounded px-3 py-1 text-sm transition-colors ${
                language === option ? "bg-accent-soft text-accent" : "text-sub hover:text-text"
              }`}
            >
              {LANGUAGE_LABEL[option]}
            </button>
          ))}
        </div>
        <CodeBlock code={article.example.code[language]} language={language} />
      </div>

      <p className="text-sm text-sub">
        <span className="text-sand">complexity</span> &middot; {article.complexity}
      </p>
    </Section>
  );
}

/** Mark-as-read plus where to go afterwards. */
function Footer({
  article,
  progress,
  prev,
  next,
  onwards,
}: {
  article: Article;
  progress: AcademyProgress;
  prev: Article | null;
  next: Article | null;
  onwards: Article | null;
}) {
  const { completed, canTrack, toggle, error } = progress;
  const done = completed.has(article.tag);
  // `onwards` is the next *unread* article when there is one, and simply the
  // next one once everything is read; the label follows whichever it turned out
  // to be rather than recomputing the search.
  const unread = onwards !== null && !completed.has(onwards.tag);

  return (
    <div className="space-y-4 border-t border-line pt-6">
      <div className="flex flex-wrap items-center gap-4">
        {canTrack ? (
          <button
            type="button"
            onClick={() => void toggle(article.tag)}
            aria-pressed={done}
            className={`cursor-pointer rounded-md border px-4 py-2 text-base transition-colors ${
              done
                ? "border-accent/40 bg-accent-soft text-accent hover:border-accent"
                : "border-line text-sub hover:border-sub hover:text-text"
            }`}
          >
            {done ? "✓ read" : "mark as read"}
          </button>
        ) : (
          <p className="text-sm text-sub">
            <Link to="/login" className="text-iris underline-offset-4 hover:underline">
              sign in
            </Link>{" "}
            to mark this as read.
          </p>
        )}

        {onwards && (
          <Link
            to={`/academy/${tagSlug(onwards.tag)}`}
            className="ml-auto rounded-md border border-accent/40 bg-accent-soft px-4 py-2 text-base text-accent transition-colors hover:border-accent"
          >
            {unread ? "next unread" : "next"}: {onwards.tag} &rarr;
          </Link>
        )}
      </div>

      {error && <p className="text-sm text-err">{error}</p>}

      <div className="flex justify-between gap-4 text-sm text-sub">
        {prev ? (
          <Link to={`/academy/${tagSlug(prev.tag)}`} className="transition-colors hover:text-text">
            &larr; {prev.tag}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/academy/${tagSlug(next.tag)}`} className="transition-colors hover:text-text">
            {next.tag} &rarr;
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}

function ArticleBody({ article, progress }: { article: Article; progress: AcademyProgress }) {
  const done = progress.completed.has(article.tag);
  const navigate = useNavigate();
  const [language, setLanguage] = useLanguage();
  const slug = tagSlug(article.tag);
  const { prev, next } = neighbours(slug);
  const onwards = nextUnread(slug, progress.completed) ?? next;

  useHotkeys([
    {
      keys: "m",
      label: done ? "mark as unread" : "mark as read",
      group: "this article",
      run: () => void progress.toggle(article.tag),
      enabled: progress.canTrack,
    },
    {
      keys: "l",
      label: `show the example in ${LANGUAGE_LABEL[language === "cpp" ? "python" : "cpp"]}`,
      group: "this article",
      run: () => setLanguage(language === "cpp" ? "python" : "cpp"),
    },
    {
      keys: "n",
      label: "next article",
      group: "this article",
      run: () => navigate(`/academy/${tagSlug(next!.tag)}`),
      enabled: next !== null,
    },
    {
      keys: "p",
      label: "previous article",
      group: "this article",
      run: () => navigate(`/academy/${tagSlug(prev!.tag)}`),
      enabled: prev !== null,
    },
    {
      keys: "u",
      label: "next one you have not read",
      group: "this article",
      run: () => navigate(`/academy/${tagSlug(onwards!.tag)}`),
      enabled: onwards !== null,
    },
  ]);

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <p className="text-sm text-sub">
          <Link to="/academy" className="transition-colors hover:text-text">
            academy
          </Link>
          {" / "}
          <span className="text-plum">tag</span>
        </p>
        <div className="flex flex-wrap items-baseline gap-4">
          <h1 className="text-3xl font-bold text-bright">{article.tag}</h1>
          {done && <span className="text-sm text-accent">✓ read</span>}
        </div>
        <p className="max-w-3xl text-base text-sub">{article.blurb}</p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <div className="min-w-0 space-y-10">
          <Section title="the idea">
            <div className="prose-statement max-w-3xl space-y-4 text-base leading-7 text-text">
              {article.idea.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Section>

          <Example article={article} language={language} setLanguage={setLanguage} />
        </div>

        <aside className="space-y-10 lg:sticky lg:top-8">
          <Section title="how to spot it">
            <Bullets items={article.spot} />
          </Section>
          <Section title="where it goes wrong">
            <Bullets items={article.pitfalls} />
          </Section>
          <Practice tag={article.tag} />
        </aside>
      </div>

      <Footer article={article} progress={progress} prev={prev} next={next} onwards={onwards} />
    </div>
  );
}

/** `/academy/:slug` — an unknown slug is a dead link, not a crash. */
export function AcademyTag() {
  const { slug = "" } = useParams();
  const article = findArticle(slug);
  const progress = useAcademyProgress();

  // A fresh article should start at the top, not wherever the last one was.
  useScrollTop(slug);

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      {article ? (
        <ArticleBody article={article} progress={progress} />
      ) : (
        <div className="space-y-3">
          <h1 className="text-3xl font-bold text-bright">no such tag</h1>
          <p className="text-base text-sub">
            nothing is written up under &ldquo;{slug}&rdquo;.{" "}
            <Link to="/academy" className="text-iris underline-offset-4 hover:underline">
              back to the index
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
