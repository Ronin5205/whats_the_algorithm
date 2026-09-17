import type { ReactNode } from "react";
import type { Example, Problem } from "../lib/supabase";
import { StatementText } from "./StatementText";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[11px] font-medium lowercase tracking-wide text-sub">{title}</h3>
      {children}
    </section>
  );
}

function SampleBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="overflow-hidden rounded border border-line">
      <div className="border-b border-line px-2.5 py-1 text-[10px] lowercase tracking-wide text-sub">
        {label}
      </div>
      <pre className="overflow-x-auto px-2.5 py-2 font-mono text-xs leading-relaxed text-text">
        {value}
      </pre>
    </div>
  );
}

function Sample({ example, index, count }: { example: Example; index: number; count: number }) {
  return (
    <div className="space-y-1.5">
      {count > 1 && <p className="text-[11px] text-sub">example {index + 1}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <SampleBlock label="input" value={example.input} />
        <SampleBlock label="output" value={example.output} />
      </div>
    </div>
  );
}

/**
 * `statement` and the specs are plain text (paragraphs separated by blank
 * lines, with [formula:…]/[figure:…] tokens for Codeforces' image-rendered
 * math); `examples` is the jsonb [{input, output}] array from the scraper.
 * The problem's `note` is *not* rendered here — it often gives the approach
 * away, so it only appears once the question has been answered.
 */
export function ProblemStatement({ problem }: { problem: Problem }) {
  return (
    <article className="space-y-5 text-sm text-text">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-mono text-base font-medium text-bright">{problem.title}</h2>
        <p className="font-mono text-[11px] text-sub">
          {problem.time_limit} &middot; {problem.memory_limit}
        </p>
      </header>

      <div className="prose-statement space-y-3 leading-relaxed">
        <StatementText text={problem.statement} />
      </div>

      {problem.input_specification && (
        <Section title="input">
          <div className="prose-statement space-y-2 leading-relaxed">
            <StatementText text={problem.input_specification} />
          </div>
        </Section>
      )}

      {problem.output_specification && (
        <Section title="output">
          <div className="prose-statement space-y-2 leading-relaxed">
            <StatementText text={problem.output_specification} />
          </div>
        </Section>
      )}

      {problem.examples.length > 0 && (
        <Section title={problem.examples.length > 1 ? "examples" : "example"}>
          <div className="space-y-3">
            {problem.examples.map((example, i) => (
              <Sample key={i} example={example} index={i} count={problem.examples.length} />
            ))}
          </div>
        </Section>
      )}
    </article>
  );
}
