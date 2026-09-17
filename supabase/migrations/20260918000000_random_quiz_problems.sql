-- Random sampling for the quiz frontend. Doing this in the database avoids both
-- shipping all ~11k rows to the browser and the `range()` trick, which would
-- return a contiguous block of problems from the same contest.
--
-- Eligibility mirrors the quiz rules: a problem is only usable if it has at
-- least one tag and is not tagged '*special' (those are non-algorithmic).
create or replace function public.random_quiz_problems(n integer)
returns setof public.problems
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.problems
  where tags <> ''
    and tags not like '%*special%'
  order by random()
  limit least(greatest(n, 1), 50);
$$;

comment on function public.random_quiz_problems(integer) is
  'Returns up to 50 random problems that have at least one non-special tag.';

-- security invoker keeps the caller's RLS in force; "Public read access" on
-- public.problems is what actually authorises the read.
grant execute on function public.random_quiz_problems(integer) to anon, authenticated;
