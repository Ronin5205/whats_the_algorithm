-- Replaces the raw-HTML problem_statements cache with the cleaned, structured
-- "problems" table (see scripts/format-statements.mjs / temp_content/problems_formatted.csv).
-- Data is reloaded from that CSV by scripts/import-problems.mjs after this migration runs.
drop table if exists public.problem_statements;

create table public.problems (
  id text primary key,
  contest_id integer not null,
  problem_index text not null,
  title text not null,
  time_limit text not null,
  memory_limit text not null,
  statement text not null,
  input_specification text not null default '',
  output_specification text not null default '',
  examples jsonb not null default '[]',
  note text not null default '',
  tags text not null default ''
);

-- Client (anon/authenticated) can read but never write; only the service-role
-- key (used by the server and import script, which bypasses RLS) writes.
alter table public.problems enable row level security;

create policy "Public read access"
  on public.problems
  for select
  using (true);
