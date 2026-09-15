-- Cache of scraped Codeforces problem statements (see server/lib/statementStore.js
-- and scripts/bulk-scrape.mjs). Populated lazily by the live app and/or in bulk by
-- the scraper script; never written to directly by client code (accessed only via
-- the secret key, server-side).
create table if not exists public.problem_statements (
  contest_id integer not null,
  problem_index text not null,
  statement_html text not null,
  fetched_at timestamptz not null default now(),
  primary key (contest_id, problem_index)
);

-- RLS is enabled with no policies: only the secret key (which carries
-- BYPASSRLS) can read/write this table. No anon/authenticated access is
-- intended since only our own server and scraper script touch it.
alter table public.problem_statements enable row level security;
