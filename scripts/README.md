# Bulk statement scraper

Pre-populates the Supabase `problem_statements` table with scraped Codeforces
problem statements, so the quiz app can serve them instantly instead of
scraping live during a quiz (it still falls back to a live scrape + write-back
for anything not yet archived — see `server/index.js`).

## Prerequisites

1. A Supabase project with the `problem_statements` table. Already set up here
   via `supabase/migrations/20260915162326_create_problem_statements.sql`
   (applied with `supabase db push --linked`).
2. `.env` in the project root with:
   ```
   SUPABASE_URL=...
   SUPABASE_SECRET_KEY=...
   ```
   (Project Settings → API in the Supabase dashboard. Use the **secret** key,
   not publishable — this script needs to bypass RLS.)

## Running it

```bash
# Small test run first — confirm it works before committing to hours of scraping
npm run bulk-scrape -- --limit=20

# Full archive (~11,400 problems as of the last check)
npm run bulk-scrape
```

Each line logged is one problem: `[123/11401] 1708/B ok|skip|fail`.

- **ok** — scraped and stored.
- **skip** — already in the table (checked once up front, not per-problem).
- **fail** — that one problem's fetch failed; the script logs it and moves on.

## What to expect

- **It's slow on purpose.** ~3-5s randomized delay between requests to stay
  polite to Codeforces, so a full run is roughly 8-12 hours. That's expected,
  not a bug — don't reduce the delay to speed it up.
- **It's resumable.** Stop it any time (Ctrl+C) and re-run later — already-stored
  problems are skipped, so it only picks up where it left off.
- **It stops itself if things go wrong.** After 8 consecutive failures (almost
  always means Codeforces/Cloudflare is throttling or blocking this run), the
  script exits instead of hammering away uselessly. Just re-run later; it'll
  resume from where it stopped.
- **The first run needs a Playwright browser fallback for the problem list**
  if Codeforces blocks the plain metadata fetch (rare — the metadata API has
  historically been less aggressively gated than the HTML problem pages).

## Notes

- Statement HTML is stripped of scripts/styles and scoped strictly to the
  problem text (title, limits, spec, samples, note) — the tags sidebar is
  never included, since that would leak the quiz answer.
- No images are stored, just `<img>` tags pointing back to codeforces.com, so
  the whole archive stays well under 100MB of text (~11,400 problems ×
  roughly 2-8KB each).
- This scrapes and stores Codeforces' copyrighted problem text for personal
  use in this quiz tool — keep it to that; don't republish the archive.

## Problem ratings

`import-ratings.mjs` fills `public.problems.rating` from the Codeforces
`problemset.problems` API — one plain HTTPS call, no scraping, no browser:

```bash
npm run import-ratings
```

It needs the same `SUPABASE_URL` / `SUPABASE_SECRET_KEY` as the importer (the
`rating` column has no write policy; only the service role can set it). Rows are
matched on `id` = contest id + problem index (`1A`), so problems the archive was
never scraped for are simply skipped, and unrated problems keep `rating = null`.
Re-run it whenever new contests have been scraped — it's a plain overwrite.
