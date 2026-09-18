import { useState } from "react";
import { describeFilters, type QuizFilters } from "../lib/filters";
import { TEMPLATES, type Template } from "../lib/templates";
import { QuizBuilder } from "./QuizBuilder";

type Props = {
  filters: QuizFilters;
  templateId: string | null;
  onPickTemplate: (template: Template) => void;
  onFiltersChange: (filters: QuizFilters) => void;
  onStart: () => void;
  loading: boolean;
  error: string | null;
};

export function StartScreen({
  filters,
  templateId,
  onPickTemplate,
  onFiltersChange,
  onStart,
  loading,
  error,
}: Props) {
  const [building, setBuilding] = useState(false);

  return (
    <div className="mx-auto flex page-fill max-w-xl pr-5">
      <div className="notebook-margin flex flex-1 flex-col justify-center gap-10 py-16 pl-8 sm:pl-10">
        <header className="space-y-5">
          <h1 className="text-3xl font-bold tracking-tight text-bright sm:text-4xl">
            what&apos;s the <span className="text-accent">algorithm</span>?
          </h1>
          <p className="text-[1.0625rem] leading-8 text-sub">
            Real Codeforces problems, one question each: what actually cracks it? The answer is
            whatever the setters <span className="text-plum">tagged</span> it with &mdash; the most
            specific tag wins.
          </p>
        </header>

        <fieldset className="space-y-3">
          <legend className="text-base text-sub">pick a round</legend>
          <ul className="grid gap-2 pt-1 sm:grid-cols-2">
            {TEMPLATES.map((template) => {
              // Stays lit while the builder is open: the filters really are still
              // this template's until you change one, which clears templateId.
              const active = template.id === templateId;
              return (
                <li key={template.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setBuilding(false);
                      onPickTemplate(template);
                    }}
                    className={`w-full cursor-pointer rounded border px-4 py-3 text-left transition active:scale-[0.99] ${
                      active
                        ? "border-accent bg-accent-soft"
                        : "border-line hover:border-accent hover:-translate-y-px"
                    }`}
                  >
                    <span className={`block text-base ${active ? "text-accent" : "text-text"}`}>
                      {template.name}
                    </span>
                    <span className="mt-0.5 block text-sm text-sub">{template.blurb}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="space-y-8">
          <button
            type="button"
            aria-expanded={building}
            onClick={() => setBuilding((open) => !open)}
            className={`cursor-pointer text-base transition ${
              building ? "text-accent" : "text-sub hover:text-text"
            }`}
          >
            {building ? "— build your own" : "+ build your own"}
          </button>

          {building && <QuizBuilder filters={filters} onChange={onFiltersChange} />}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={onStart}
            disabled={loading}
            className="cursor-pointer rounded bg-surface px-8 py-3.5 text-base font-medium text-text transition hover:bg-accent hover:text-bg active:scale-[0.98] disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text"
          >
            {loading ? "digging some up…" : "let’s go"}
          </button>
          <p className="text-sm text-sub">
            {filters.length} questions &middot; {describeFilters(filters)}
          </p>
        </div>

        {error && (
          <p role="alert" className="text-base text-err">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
