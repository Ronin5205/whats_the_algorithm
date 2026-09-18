-- Codeforces difficulty rating, loaded by scripts/import-ratings.mjs from the
-- public problemset.problems API. Nullable: unrated problems exist, and a round
-- filtered by rating simply excludes them.
alter table public.problems add column rating integer;

create index problems_rating_idx on public.problems (rating);

comment on column public.problems.rating is
  'Codeforces problem rating (~800-3500), null when the problem is unrated.';
