-- Some Codeforces problems (e.g. contests 2079/2080) have no HTML statement
-- at all — the page redirects straight to a PDF download. Rather than
-- re-attempting (and re-triggering) that download on every scraper run,
-- such problems are recorded with a null statement_html and a reason, so
-- the existing "already stored" skip in scripts/bulk-scrape.mjs covers them
-- for good. The check constraint keeps every row meaningful: it must carry
-- either a real statement or an explanation for why it doesn't have one.
alter table public.problem_statements
  alter column statement_html drop not null;

alter table public.problem_statements
  add column unavailable_reason text;

alter table public.problem_statements
  add constraint problem_statements_html_or_reason_chk
  check (statement_html is not null or unavailable_reason is not null);
