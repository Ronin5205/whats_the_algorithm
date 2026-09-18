import { useMemo } from "react";
import hljs from "highlight.js/lib/core";
import cpp from "highlight.js/lib/languages/cpp";
import python from "highlight.js/lib/languages/python";
import type { Language } from "../lib/academy";

/**
 * Only the two grammars the academy writes examples in are registered, off
 * highlight.js' bare core — the full bundle carries ~190 languages and a
 * detection pass none of this needs, since every block already knows what it
 * is. The `Language` union doubles as the grammar name, so the two cannot
 * drift apart.
 */
hljs.registerLanguage("cpp", cpp);
hljs.registerLanguage("python", python);

/**
 * One highlighted example. The markup is highlight.js' own — it escapes the
 * source as it tokenises, and the source is a string literal from
 * `academy-articles.ts` rather than anything a viewer supplies.
 *
 * Token colours come from the page's palette, in `index.css` under `.hljs`;
 * none of highlight.js' own stylesheets are loaded.
 */
export function CodeBlock({ code, language }: { code: string; language: Language }) {
  const html = useMemo(() => hljs.highlight(code, { language }).value, [code, language]);

  return (
    <pre className="hljs overflow-x-auto p-4 text-sm leading-6 text-text">
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
}
