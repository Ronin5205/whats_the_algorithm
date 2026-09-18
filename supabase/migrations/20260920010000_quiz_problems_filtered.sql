-- Filtered, unseen-first problem sampling. Replaces random_quiz_problems(n),
-- which could only draw uniformly from the whole eligible pool.
drop function if exists public.random_quiz_problems(integer);

-- security definer, unlike the function it replaces: the body reads
-- public.quiz_answers, and `anon` has no privilege on that table at all (see
-- 20260919010000_revoke_anon_from_history.sql), so an invoker call would fail
-- outright for the signed-out visitors the quiz still supports. The definer
-- rights are confined by the explicit `r.user_id = (select auth.uid())`
-- predicate below: the only thing they buy is the caller's *own* answer rows,
-- and none of those rows leave the function -- the result set is
-- public.problems, which is world-readable anyway.
create function public.quiz_problems(
  n integer,
  include_tags text[] default '{}',
  exclude_tags text[] default '{}',
  rating_min integer default null,
  rating_max integer default null
)
returns setof public.problems
language sql
stable
security definer
set search_path = ''
as $$
  with solved as (
    select distinct a.problem_id
    from public.quiz_answers a
    join public.quiz_rounds r on r.id = a.round_id
    where r.user_id = (select auth.uid())
      and a.selected_tag = a.answer_tag
  )
  select p.*
  from public.problems p
  where p.tags <> ''
    and p.tags not like '%*special%'
    and (coalesce(cardinality(include_tags), 0) = 0
         or string_to_array(p.tags, ',') && include_tags)
    and (coalesce(cardinality(exclude_tags), 0) = 0
         or not (string_to_array(p.tags, ',') && exclude_tags))
    and (rating_min is null or p.rating >= rating_min)
    and (rating_max is null or p.rating <= rating_max)
  -- Problems already answered correctly sort last rather than being filtered
  -- out: that is the "don't repeat them unless you've run out" rule, without a
  -- second query or a fallback branch.
  order by (p.id in (select problem_id from solved)), random()
  limit least(greatest(n, 1), 50);
$$;

comment on function public.quiz_problems(integer, text[], text[], integer, integer) is
  'Up to 50 quizzable problems matching the tag/rating filters, with problems the caller has already answered correctly sorted last.';

grant execute on function public.quiz_problems(integer, text[], text[], integer, integer)
  to anon, authenticated;

-- One row per answer the caller has ever given, with the problem's rating, so
-- the dashboard can fold a Codeforces-style Elo over them in order. Elo is
-- path-dependent, so the fold itself lives in the client (src/lib/elo.ts).
-- security_invoker keeps the caller's RLS on quiz_answers in force, exactly
-- like public.user_tag_accuracy.
create view public.user_answer_log
with (security_invoker = true) as
  select
    a.id,
    r.created_at,
    p.rating,
    (a.selected_tag = a.answer_tag) as correct
  from public.quiz_answers a
  join public.quiz_rounds r on r.id = a.round_id
  join public.problems p on p.id = a.problem_id;

grant select on public.user_answer_log to authenticated;
revoke all on public.user_answer_log from anon;
