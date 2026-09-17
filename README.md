# whats_the_algorithm

A Codeforces problem-statement scraper that archives problem statements into
Supabase for personal use.

See [`scripts/README.md`](scripts/README.md) for how to run it, and
[`DEPLOYMENT.md`](DEPLOYMENT.md) for shipping the quiz app.

## Setup

1. `npm install` (also downloads the Playwright Chromium browser via `postinstall`).
2. Create a Supabase project, then apply the schema:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push --linked
   ```
3. Copy `.env.example` to `.env` and fill in `SUPABASE_URL` / `SUPABASE_SECRET_KEY`
   (Project Settings → API — use the **secret** key, not publishable).
