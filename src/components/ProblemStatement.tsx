import type { ReactNode } from "react";
import type { Example, Problem } from "../lib/supabase";
import { StatementText } from "./StatementText";

function Section({
  title,
  tone,
  children,
}: {
  title: string;
  tone: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className={`text-xs font-medium lowercase tracking-wide ${tone}`}>{title}</h3>
      {children}
    </section>
  );
}

function SampleBlock({ label, tone, value }: { label: string; tone: string; value: string }) {
  return (
    <div className="overflow-hidden rounded border border-line">
      <div className={`border-b border-line px-3.5 py-1.5 text-[11px] lowercase tracking-wide ${tone}`}>
        {label}
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-sm leading-relaxed text-text">
        {value}
      </pre>
    </div>
  );
}

function Sample({ example, index, count }: { example: Example; index: number; count: number }) {
  return (
    <div className="space-y-2.5">
      {count > 1 && <p className="text-xs text-sub">example {index + 1}</p>}
      <div className="space-y-3">
        <SampleBlock label="input" tone="text-iris" value={example.input} />
        <SampleBlock label="output" tone="text-sand" value={example.output} />
      </div>
    </div>
  );
}

/**
 * The problem narrative — title and statement prose only. The I/O contract
 * lives in `ProblemIO` so the two can sit in separate notebook columns.
 *
 * `statement` and the specs are plain text (paragraphs separated by blank
 * lines, with [formula:…]/[figure:…] tokens for Codeforces' image-rendered
 * math); `examples` is the jsonb [{input, output}] array from the scraper.
 * The problem's `note` is *not* rendered here — it often gives the approach
 * away, so it only appears once the question has been answered.
 */
export function ProblemStatement({ problem }: { problem: Problem }) {
  return (
    <article className="text-base text-text">
      <header className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-mono text-xl font-medium text-bright">{problem.title}</h2>
        <p className="font-mono text-xs text-sand/80">
          {problem.time_limit} &middot; {problem.memory_limit}
        </p>
      </header>

      <div className="prose-statement space-y-8 text-[1.0625rem] leading-8">
        <StatementText text={problem.statement} />
      </div>
    </article>
  );
}

/** Input spec, output spec and the sample cases — the problem's I/O contract. */
export function ProblemIO({ problem }: { problem: Problem }) {
  return (
    <div className="space-y-8 text-base text-text">
      {problem.input_specification && (
        <Section title="what you get" tone="text-iris">
          <div className="prose-statement space-y-3 text-[1.0625rem] leading-8">
            <StatementText text={problem.input_specification} />
          </div>
        </Section>
      )}

      {problem.output_specification && (
        <Section title="what to print" tone="text-sand">
          <div className="prose-statement space-y-3 text-[1.0625rem] leading-8">
            <StatementText text={problem.output_specification} />
          </div>
        </Section>
      )}

      {problem.examples.length > 0 && (
        <Section title="for instance" tone="text-plum">
          <div className="space-y-5">
            {problem.examples.map((example, i) => (
              <Sample key={i} example={example} index={i} count={problem.examples.length} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
