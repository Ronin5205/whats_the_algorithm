import { createClient } from "@supabase/supabase-js";

let client = null;

// Lazy + fails only when actually used, so the dev server can still boot
// (live-scrape-only, no persistence) before Supabase is configured.
export function getSupabase() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) {
      throw new Error(
        "Missing SUPABASE_URL / SUPABASE_SECRET_KEY env vars. Copy .env.example to .env, fill them in, and run with `node --env-file-if-exists=.env ...`."
      );
    }
    client = createClient(url, key);
  }
  return client;
}
