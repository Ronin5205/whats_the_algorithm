import { createReadStream, createWriteStream } from "node:fs";
import { parse } from "csv-parse";
import { stringify } from "csv-stringify";
import * as cheerio from "cheerio";
import { fetchViaHttp, fetchViaBrowser } from "../server/lib/statementFetcher.js";

const INPUT_PATH = new URL("../temp_content/problem_statements_rows.csv", import.meta.url);
const OUTPUT_PATH = new URL("../temp_content/problems_formatted.csv", import.meta.url);

// Below this, a "statement" isn't a real problem statement -- it's leftover
// source-scrape damage (the live page's main body div came back empty, or
// the statement is PDF-only with no HTML body at all). Such rows get
// dropped rather than shipped half-empty.
const MIN_STATEMENT_LENGTH = 15;

const COLUMNS = [
  "id",
  "contest_id",
  "problem_index",
  "title",
  "time_limit",
  "memory_limit",
  "statement",
  "input_specification",
  "output_specification",
  "examples",
  "note",
  "tags",
];

// --- Codeforces tags (public API, same endpoint bulk-scrape.mjs uses) ---

async function fetchTagsMap() {
  const url = "https://codeforces.com/api/problemset.problems";
  let text;
  try {
    text = await fetchViaHttp(url);
  } catch {
    console.log("Plain fetch for the problem list was blocked, falling back to browser...");
    text = await fetchViaBrowser(url);
  }
  const data = JSON.parse(text);
  if (data.status !== "OK") throw new Error(data.comment ?? "Codeforces API returned an error");

  const map = new Map();
  for (const p of data.result.problems) {
    if (typeof p.contestId !== "number" || typeof p.index !== "string") continue;
    map.set(`${p.contestId}/${p.index}`, p.tags ?? []);
  }
  return map;
}

// --- HTML -> plain text ---

// Codeforces pads math markup with several invisible/near-invisible Unicode
// spacing characters (thin space, narrow no-break space, zero-width space,
// en space, the U+2800 braille-blank hack) that read as normal spaces on the
// live site but show up as odd gaps or tofu boxes in a spreadsheet. Collapse
// them all to a plain space (the zero-width ones just vanish).
const ZERO_WIDTH_CHARS = /[​⁠﻿]/g;
const WEIRD_SPACE_CHARS = /[  -   ⠀]/g;

function normalizeWeirdChars(text) {
  return text.replace(ZERO_WIDTH_CHARS, "").replace(WEIRD_SPACE_CHARS, " ");
}

// cheerio helper: convert a node's HTML into readable plain text.
function textFromNode($, $node) {
  const clone = $node.clone();
  clone.find("br").replaceWith("\n");
  // sup/sub (exponents, indices) lose all meaning once flattened to plain
  // text next to their base (e.g. 10^9 would become "109") unless marked.
  clone.find("sup").each((_, el) => {
    const $el = $(el);
    $el.replaceWith(`^(${$el.text().trim()})`);
  });
  clone.find("sub").each((_, el) => {
    const $el = $(el);
    $el.replaceWith(`_(${$el.text().trim()})`);
  });
  clone.find("img").each((_, el) => {
    $(el).replaceWith("[image]");
  });
  clone.find("p, div, li, tr, center").after("\n\n");

  let text = clone.text();
  text = normalizeWeirdChars(text);
  text = text.replace(/[ \t]+/g, " ");
  text = text
    .split("\n")
    .map((line) => line.trim())
    .join("\n");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
}

// Remove a section's own label (e.g. "Input", "Output", "Note" .section-title
// div) before extracting its text, so the label doesn't leak into the value.
function textFromSection($, $node) {
  const clone = $node.clone();
  clone.find(".section-title").remove();
  return textFromNode($, clone);
}

// .header's .time-limit / .memory-limit divs hold a .property-title label
// followed by the value as a text node; strip the label before reading text.
function textFromHeaderProperty($, $header, className) {
  const $prop = $header.find(`.${className}`).first();
  if ($prop.length === 0) return "";
  const clone = $prop.clone();
  clone.find(".property-title").remove();
  return textFromNode($, clone).trim();
}

function parseExamples($, $sampleTests) {
  const inputs = $sampleTests
    .find("> .sample-test > .input, > .input")
    .toArray()
    .map((el) => extractPre($, $(el)));
  const outputs = $sampleTests
    .find("> .sample-test > .output, > .output")
    .toArray()
    .map((el) => extractPre($, $(el)));

  const count = Math.min(inputs.length, outputs.length);
  const examples = [];
  for (let i = 0; i < count; i++) {
    examples.push({ input: inputs[i], output: outputs[i] });
  }
  return examples;
}

function extractPre($, $inputOrOutput) {
  const $pre = $inputOrOutput.find("pre").first();
  if ($pre.length === 0) return "";
  const clone = $pre.clone();
  clone.find("br").replaceWith("\n");
  let text = clone.text();
  text = normalizeWeirdChars(text);
  text = text.replace(/\n+$/g, "");
  return text;
}

function extractTitle($, $header) {
  const raw = $header.find(".title").first().text().trim();
  return raw.replace(/^[A-Za-z0-9]+\.\s*/, "").trim();
}

function parseStatementHtml(html) {
  const $ = cheerio.load(`<root>${html}</root>`);
  const $root = $("root");
  const $header = $root.children(".header").first();

  const title = extractTitle($, $header);
  const timeLimit = textFromHeaderProperty($, $header, "time-limit");
  const memoryLimit = textFromHeaderProperty($, $header, "memory-limit");

  const statementParts = [];
  let inputSpec = "";
  let outputSpec = "";
  let note = "";
  let examples = [];

  $root.children().each((_, el) => {
    const $el = $(el);
    if ($el.is(".header")) return;
    if ($el.is(".input-specification")) {
      inputSpec = textFromSection($, $el);
      return;
    }
    if ($el.is(".output-specification")) {
      outputSpec = textFromSection($, $el);
      return;
    }
    if ($el.is(".sample-tests")) {
      examples = parseExamples($, $el);
      return;
    }
    if ($el.is(".note")) {
      note = textFromSection($, $el);
      return;
    }
    // Anything else (the main body, epigraphs, or odd extra sections some
    // problems have) is kept rather than dropped.
    const text = textFromNode($, $el);
    if (text) statementParts.push(text);
  });

  return {
    title,
    timeLimit,
    memoryLimit,
    statement: statementParts.join("\n\n"),
    inputSpec,
    outputSpec,
    examples,
    note,
  };
}

// Rows whose "statement" is unusably short (the scrape came back with an
// empty main body, or the problem is PDF-only and never had real HTML text)
// aren't a real problem statement -- flag them for removal.
function isIncomplete(statement) {
  const s = statement.trim();
  if (s.length < MIN_STATEMENT_LENGTH) return true;
  if (/as a pdf/i.test(s) && s.length < 80) return true;
  return false;
}

async function main() {
  console.log("Fetching tags from Codeforces API...");
  const tagsMap = await fetchTagsMap();
  console.log(`${tagsMap.size} problems with tags.`);

  const parser = createReadStream(INPUT_PATH).pipe(
    parse({ columns: true, relax_quotes: false })
  );
  const stringifier = stringify({ header: true, columns: COLUMNS });
  const out = createWriteStream(OUTPUT_PATH);
  out.write("﻿"); // UTF-8 BOM so Excel renders Cyrillic/math symbols correctly
  stringifier.pipe(out);

  let read = 0;
  let droppedNoHtml = 0;
  let droppedIncomplete = 0;
  let written = 0;
  let tagsMatched = 0;

  for await (const row of parser) {
    read += 1;
    const html = (row.statement_html ?? "").trim();
    if (!html) {
      droppedNoHtml += 1;
      continue;
    }

    const { title, timeLimit, memoryLimit, statement, inputSpec, outputSpec, examples, note } =
      parseStatementHtml(html);

    if (isIncomplete(statement)) {
      droppedIncomplete += 1;
      continue;
    }

    const key = `${row.contest_id}/${row.problem_index}`;
    const tags = tagsMap.get(key);
    if (tags) tagsMatched += 1;

    stringifier.write({
      id: `${row.contest_id}${row.problem_index}`,
      contest_id: row.contest_id,
      problem_index: row.problem_index,
      title,
      time_limit: timeLimit,
      memory_limit: memoryLimit,
      statement,
      input_specification: inputSpec,
      output_specification: outputSpec,
      examples: JSON.stringify(examples),
      note,
      tags: (tags ?? []).join(","),
    });
    written += 1;

    if (read % 2000 === 0) console.log(`...${read} rows read`);
  }

  stringifier.end();
  await new Promise((resolve) => stringifier.on("finish", resolve));

  console.log(
    `Done. Read ${read}, dropped ${droppedNoHtml} (no statement html), ` +
      `dropped ${droppedIncomplete} (incomplete statement), wrote ${written}. ` +
      `Tags matched for ${tagsMatched}/${written} rows.`
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exitCode = 1;
});
