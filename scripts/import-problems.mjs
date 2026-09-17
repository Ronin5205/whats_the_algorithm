import { readFileSync } from "node:fs";
import { parse } from "csv-parse";
import { getSupabase } from "../server/lib/supabaseClient.js";

const INPUT_PATH = new URL("../temp_content/problems_formatted.csv", import.meta.url);
const TABLE = "problems";
const BATCH_SIZE = 500;

async function main() {
  const supabase = getSupabase();
  // Excel re-saved this file with the header field quoted (`"﻿id"`
  // instead of a leading `﻿id,`), so the BOM is no longer at offset 0.
  // It's never legitimate CSV content, so just strip every occurrence.
  const text = readFileSync(INPUT_PATH, "utf8").replace(/﻿/g, "");
  const parser = parse(text, { columns: true, relax_quotes: false });

  let batch = [];
  let inserted = 0;

  async function flush() {
    if (batch.length === 0) return;
    const { error } = await supabase.from(TABLE).insert(batch);
    if (error) throw error;
    inserted += batch.length;
    console.log(`...inserted ${inserted} rows`);
    batch = [];
  }

  for await (const row of parser) {
    batch.push({
      id: row.id,
      contest_id: Number(row.contest_id),
      problem_index: row.problem_index,
      title: row.title,
      time_limit: row.time_limit,
      memory_limit: row.memory_limit,
      statement: row.statement,
      input_specification: row.input_specification,
      output_specification: row.output_specification,
      examples: JSON.parse(row.examples),
      note: row.note,
      tags: row.tags,
    });
    if (batch.length >= BATCH_SIZE) await flush();
  }
  await flush();

  console.log(`Done. Inserted ${inserted} rows into "${TABLE}".`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exitCode = 1;
});
