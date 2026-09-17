import { Fragment, type ReactNode } from "react";
import katex from "katex";

/**
 * Statement text arrives as plain text carrying two kinds of markup, which
 * Codeforces never mixes within one problem:
 *
 *  - `$$$...$$$` — real LaTeX, on problems from ~2016 onwards. Rendered with
 *    KaTeX, so it is crisp at any zoom, picks up the page's text colour, and
 *    copies back out as LaTeX (KaTeX emits the source in a MathML annotation).
 *  - `[formula:URL]` / `[figure:URL]` — older problems, where the server
 *    rendered maths to a PNG. No LaTeX survives anywhere for these: the images
 *    carry no alt text, so the picture is all there is.
 *
 * The PNGs are grayscale+alpha — black ink on a transparent background, drawn
 * for a white page. Formulas are therefore inverted, which turns the ink white
 * and leaves the background transparent, so they sit in the sentence like the
 * text around them. Figures keep a light plate instead: inverting a diagram
 * flips its shading, and on something like 3A's chessboard that would swap the
 * black and white squares the problem is about.
 */
// Every maths span reaches here as an inline $$$...$$$ toggle: the formatter
// has already rewritten Codeforces' $$$$$$display$$$$$$ form into a paragraph
// of its own, which is what `ONLY_MATH` below detects. That matters because
// adjacent inline spans ("$$$a$$$" immediately followed by "$$$b$$$") produce
// six dollars too, and are far more common than real display maths.
const TOKEN = /\$\$\$([\s\S]+?)\$\$\$|\[(formula|figure):(https:\/\/[^\]\s]+)\]/g;
const ONLY_MATH = /^\$\$\$([\s\S]+)\$\$\$$/;

function Math({ tex, display }: { tex: string; display: boolean }) {
  // The formatter already proved every delimited expression renders, so this
  // is a backstop: throwOnError keeps a bad one from blanking the statement.
  const html = katex.renderToString(tex, { throwOnError: false, strict: false, displayMode: display });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

function FormulaImage({ src }: { src: string }) {
  return (
    <img
      src={src}
      alt="formula"
      loading="lazy"
      className="mx-0.5 inline-block max-w-full translate-y-[0.15em] align-baseline invert"
    />
  );
}

function FigureImage({ src }: { src: string }) {
  return (
    <figure className="my-4 flex justify-center">
      <img
        src={src}
        alt="figure"
        loading="lazy"
        className="max-w-full rounded bg-[#e6e4de] p-3 ring-1 ring-black/20"
      />
    </figure>
  );
}

/** Splits one paragraph into runs of text, rendered maths and inline images. */
function InlineRuns({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const [token, tex, kind, src] = match;
    const start = match.index;
    if (start > last) parts.push(text.slice(last, start));
    if (tex !== undefined) {
      // A span that still contains a delimiter came from unpaired maths in the
      // source; show it as text rather than an error box.
      parts.push(
        tex.includes("$$$") ? tex : <Math key={start} tex={tex} display={false} />,
      );
    } else {
      // A figure that ended up mid-paragraph still renders; only its block
      // framing is lost, which beats dropping it.
      parts.push(
        kind === "formula" ? (
          <FormulaImage key={start} src={src} />
        ) : (
          <FigureImage key={start} src={src} />
        ),
      );
    }
    last = start + token.length;
  }
  parts.push(text.slice(last));
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </>
  );
}

/**
 * Renders one of the plain-text columns: blank-line-separated paragraphs, with
 * single newlines preserved inside a paragraph.
 */
export function StatementText({ text }: { text: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <>
      {blocks.map((block, i) => {
        // A paragraph that is nothing but a figure would render as an empty
        // <p> wrapped around a block element, so lift it out.
        const onlyFigure = block.match(/^\[figure:(https:\/\/[^\]\s]+)\]$/);
        if (onlyFigure) return <FigureImage key={i} src={onlyFigure[1]} />;
        // A paragraph that is a single maths span is Codeforces display maths.
        const onlyMath = block.match(ONLY_MATH);
        if (onlyMath && !onlyMath[1].includes("$$$")) {
          return <Math key={i} tex={onlyMath[1]} display />;
        }
        return (
          <p key={i} className="whitespace-pre-line">
            <InlineRuns text={block} />
          </p>
        );
      })}
    </>
  );
}
