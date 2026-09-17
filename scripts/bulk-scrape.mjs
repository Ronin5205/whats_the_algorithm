import { getSupabase } from "../server/lib/supabaseClient.js";
import {
  fetchViaHttp,
  fetchViaBrowser,
  closeBrowser,
  scrapeStatement,
  NoHtmlStatementError,
} from "../server/lib/statementFetcher.js";

const TABLE = "problem_statements";
const MIN_DELAY_MS = 2000;
const JITTER_MS = 1000;
const MAX_CONSECUTIVE_FAILURES = 8;

const limitArg = process.argv.slice(2).find((a) => a.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchProblemList() {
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
  return data.result.problems.filter(
    (p) => typeof p.contestId === "number" && typeof p.index === "string"
  );
}

// One paginated read of every already-stored key, instead of a per-problem
// query, since the table will eventually hold thousands of rows.
async function fetchExistingKeys(supabase) {
  const keys = new Set();
  const pageSize = 1000;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from(TABLE)
      .select("contest_id, problem_index")
      .range(from, from + pageSize - 1);
    if (error) throw error;
    for (const row of data) keys.add(`${row.contest_id}/${row.problem_index}`);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return keys;
}

async function main() {
  const supabase = getSupabase();

  console.log("Fetching full problem list...");
  const problems = await fetchProblemList();
  console.log(`${problems.length} problems in the archive.`);

  console.log("Loading already-stored problems...");
  const existing = await fetchExistingKeys(supabase);
  console.log(`${existing.size} already stored.`);

  const toProcess = problems.slice(0, Number.isFinite(limit) ? limit : problems.length);
  let consecutiveFailures = 0;
  let scraped = 0;
  let skipped = 0;
  let unavailable = 0;

  for (let i = 0; i < toProcess.length; i++) {
    const { contestId, index } = toProcess[i];
    const label = `[${i + 1}/${toProcess.length}] ${contestId}/${index}`;
    const key = `${contestId}/${index}`;

    if (existing.has(key)) {
      console.log(`${label} skip (already stored)`);
      skipped += 1;
      continue;
    }

    try {
      const statementHtml = await scrapeStatement(contestId, index);
      const { error } = await supabase
        .from(TABLE)
        .upsert(
          { contest_id: contestId, problem_index: index, statement_html: statementHtml },
          { onConflict: "contest_id,problem_index" }
        );
      if (error) throw error;

      console.log(`${label} ok`);
      scraped += 1;
      consecutiveFailures = 0;
    } catch (err) {
      if (err instanceof NoHtmlStatementError) {
        // Permanent, not a block: record it so future runs skip it via the
        // existing "already stored" check instead of re-triggering the
        // same download every time.
        const { error } = await supabase
          .from(TABLE)
          .upsert(
            { contest_id: contestId, problem_index: index, statement_html: null, unavailable_reason: err.message },
            { onConflict: "contest_id,problem_index" }
          );
        if (error) throw error;

        console.log(`${label} skip (${err.message})`);
        unavailable += 1;
        consecutiveFailures = 0;
      } else {
        consecutiveFailures += 1;
        console.error(`${label} fail: ${err.message ?? err} (consecutive failures: ${consecutiveFailures})`);
        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          console.error(
            `Stopping after ${MAX_CONSECUTIVE_FAILURES} consecutive failures — likely blocked. ` +
              "Re-run this script later to resume (already-stored problems are skipped)."
          );
          break;
        }
      }
    }

    await sleep(MIN_DELAY_MS + Math.random() * JITTER_MS);
  }

  await closeBrowser();
  console.log(
    `Done. Scraped ${scraped}, skipped ${skipped} (already stored), ${unavailable} unavailable (no HTML statement).`
  );
}

main()
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(() => closeBrowser());
