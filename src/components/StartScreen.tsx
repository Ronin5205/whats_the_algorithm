import { useState } from "react";
import { useHotkeys } from "../lib/hotkeys";
import {
  deleteCustomTemplate,
  isCustomTemplate,
  loadCustomTemplates,
  saveCustomTemplate,
} from "../lib/customTemplates";
import { describeFilters, hasEnoughTags, type QuizFilters } from "../lib/filters";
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
  const [customTemplates, setCustomTemplates] = useState<Template[]>(loadCustomTemplates);
  const [newTemplateName, setNewTemplateName] = useState("");

  const allTemplates = [...TEMPLATES, ...customTemplates];

  // Presets may use fewer tags than MIN_INCLUDE_TAGS on purpose (see
  // templates.ts) -- the rule only bites once you've diverged from one, which
  // is what clears templateId.
  const tooFewTags = templateId === null && !hasEnoughTags(filters);

  useHotkeys([
    {
      keys: "Enter",
      label: loading ? "starting…" : "start the round",
      group: "starting a round",
      run: onStart,
      enabled: !loading && !tooFewTags,
    },
    {
      keys: "b",
      label: building ? "close the round builder" : "build your own round",
      group: "starting a round",
      run: () => setBuilding((open) => !open),
    },
  ]);

  /** Selects the template, then drops straight into editing it. */
  function customize(template: Template) {
    onPickTemplate(template);
    setBuilding(true);
  }

  function removeCustom(id: string) {
    deleteCustomTemplate(id);
    setCustomTemplates((current) => current.filter((template) => template.id !== id));
  }

  function saveAsTemplate() {
    const name = newTemplateName.trim();
    if (!name) return;
    const saved = saveCustomTemplate(name, filters);
    setCustomTemplates((current) => [...current, saved]);
    setNewTemplateName("");
    onPickTemplate(saved);
  }

  return (
    <div className="page-fill flex justify-center px-5 py-16 sm:px-10">
      <div
        className={`mx-auto flex w-full gap-8 transition-[max-width] duration-500 ease-in-out ${
          building ? "max-w-6xl" : "max-w-3xl"
        }`}
      >
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-10">
          <header className="space-y-5">
            <h1 className="text-3xl font-bold tracking-tight text-bright sm:text-4xl">
              what&apos;s the <span className="text-accent">algorithm</span>?
            </h1>
            <p className="text-[1.0625rem] leading-8 text-sub">
              Real Codeforces problems, one question each: what actually cracks it? The answer is
              whatever the setters <span className="text-plum">tagged</span> it with &mdash; the
              most specific tag wins.
            </p>
          </header>

          <fieldset className="space-y-3">
            <legend className="text-base text-sub">pick a round</legend>
            <ul className="grid gap-3 pt-1 sm:grid-cols-2 xl:grid-cols-3">
              {allTemplates.map((template) => {
                // Stays lit while the builder is open: the filters really are still
                // this template's until you change one, which clears templateId.
                const active = template.id === templateId;
                const custom = isCustomTemplate(template.id);
                return (
                  <li key={template.id} className="group relative">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setBuilding(false);
                        onPickTemplate(template);
                      }}
                      className={`flex h-full w-full cursor-pointer flex-col gap-1 rounded-2xl border p-4 pr-9 text-left shadow-sm transition active:scale-[0.99] ${
                        active
                          ? "border-accent bg-accent-soft shadow-none"
                          : "border-line bg-surface hover:-translate-y-0.5 hover:border-accent hover:shadow-md hover:shadow-black/20"
                      }`}
                    >
                      <span className={`block text-base font-medium ${active ? "text-accent" : "text-text"}`}>
                        {template.name}
                        {custom && <span className="ml-2 text-xs font-normal text-plum">yours</span>}
                      </span>
                      <span className="block text-sm leading-snug text-sub">{template.blurb}</span>
                    </button>

                    <button
                      type="button"
                      title="customize"
                      aria-label={`customize ${template.name}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        customize(template);
                      }}
                      className="absolute right-2 top-2 cursor-pointer rounded-full p-1.5 text-sub opacity-0 transition hover:text-accent focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      ✎
                    </button>

                    {custom && (
                      <button
                        type="button"
                        title="delete"
                        aria-label={`delete ${template.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          removeCustom(template.id);
                        }}
                        className="absolute right-2 bottom-2 cursor-pointer rounded-full p-1.5 text-sub opacity-0 transition hover:text-err focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        ✕
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <div className="space-y-6">
            <button
              type="button"
              aria-expanded={building}
              onClick={() => setBuilding((open) => !open)}
              className={`cursor-pointer rounded-2xl border px-4 py-3 text-left text-base transition ${
                building
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-surface text-sub hover:border-accent hover:text-text"
              }`}
            >
              {building ? "— build your own" : "+ build your own"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={onStart}
              disabled={loading || tooFewTags}
              className={`cursor-pointer rounded-2xl bg-surface px-8 py-3.5 text-base font-medium text-text shadow-sm transition hover:bg-accent hover:text-bg active:scale-[0.98] disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text ${loading ? "disabled:cursor-wait" : "disabled:cursor-not-allowed"}`}
            >
              {loading ? "digging some up…" : "let’s go"}
            </button>
            <p className="font-mono text-xs text-sub/70">enter &crarr;</p>
            <p className="text-sm text-sub">
              {filters.length} questions &middot; {describeFilters(filters)}
            </p>
          </div>

          {tooFewTags && (
            <p role="alert" className="text-base text-err">
              pick at least 4 tags, or clear them all, before starting.
            </p>
          )}

          {error && (
            <p role="alert" className="text-base text-err">
              {error}
            </p>
          )}
        </div>

        <aside
          className={`shrink-0 overflow-hidden transition-[width,opacity] duration-500 ease-in-out ${
            building ? "w-full max-w-sm opacity-100" : "w-0 opacity-0"
          }`}
        >
          <div className="w-[24rem] max-w-sm space-y-6 rounded-2xl border border-line bg-surface p-6 lg:sticky lg:top-16">
            <QuizBuilder filters={filters} onChange={onFiltersChange} />

            <div className="space-y-2 border-t border-line pt-5">
              <label htmlFor="template-name" className="block text-sm text-sub">
                save this round as a template
              </label>
              <div className="flex gap-2">
                <input
                  id="template-name"
                  value={newTemplateName}
                  onChange={(event) => setNewTemplateName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      saveAsTemplate();
                    }
                  }}
                  placeholder="name it"
                  className="min-w-0 flex-1 rounded border border-line bg-bg px-3 py-2 text-sm text-text outline-none placeholder:text-sub focus:border-accent"
                />
                <button
                  type="button"
                  onClick={saveAsTemplate}
                  disabled={!newTemplateName.trim()}
                  className="shrink-0 cursor-pointer rounded border border-line px-3 py-2 text-sm text-text transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-text"
                >
                  save
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
