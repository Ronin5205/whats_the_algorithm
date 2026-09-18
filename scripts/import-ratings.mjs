import { getSupabase } from "../server/lib/supabaseClient.js";

const API = "https://codeforces.com/api/problemset.problems";
const TABLE = "problems";
// One statement per distinct rating rather than per problem: there are ~30
// ratings but ~10k problems, so this is 30 round trips instead of 10,000.
const ID_CHUNK = 500;

async function main() {
  const supabase = getSupabase();

  console.log(`Fetching ${API} ...`);
  const response = await fetch(API);
  if (!response.ok) throw new Error(`Codeforces API returned ${response.status}`);
  const body = await response.json();
  if (body.status !== "OK") throw new Error(`Codeforces API: ${body.comment ?? body.status}`);

  // `id` is the contest id immediately followed by the problem index ("1A"),
  // the convention temp_content/problems_formatted.csv was built with.
  const byRating = new Map();
  for (const problem of body.result.problems) {
    if (typeof problem.rating !== "number") continue; // unrated
    const id = `${problem.contestId}${problem.index}`;
    if (!byRating.has(problem.rating)) byRating.set(problem.rating, []);
    byRating.get(problem.rating).push(id);
  }

  let updated = 0;
  for (const [rating, ids] of [...byRating].sort((a, b) => a[0] - b[0])) {
    for (let i = 0; i < ids.length; i += ID_CHUNK) {
      const chunk = ids.slice(i, i + ID_CHUNK);
      // `.in()` silently ignores ids that aren't in the table, which is what we
      // want: the API covers contests this dataset was never scraped for.
      const { data, error } = await supabase
        .from(TABLE)
        .update({ rating })
        .in("id", chunk)
        .select("id");
      if (error) throw error;
      updated += data.length;
    }
    console.log(`...rating ${rating}: ${ids.length} problems on Codeforces`);
  }

  console.log(`Done. Set a rating on ${updated} rows in "${TABLE}".`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exitCode = 1;
});
