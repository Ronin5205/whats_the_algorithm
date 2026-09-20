-- Practice problems for one academy tag (see src/pages/Academy.tsx): a
-- handful spread across the tag's rating range so the list reads easy to
-- hard, like a neetcode-style "practice these" block under the article.
--
-- Within each rating bucket the candidate with the fewest other tags wins,
-- so a problem picked for e.g. "binary search" isn't also carrying five
-- unrelated tags that would make the technique hard to spot in it.
--
-- No index backs the `string_to_array(tags, ',') @> array[...]` filter: the
-- table is ~11k rows and this runs once per article view, not in a hot loop,
-- so a sequential scan is the simplest thing that works.
create function public.academy_practice_problems(p_tag text, p_count integer default 6)
returns table (
  id text,
  contest_id integer,
  problem_index text,
  title text,
  rating integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with candidates as (
    select
      p.id, p.contest_id, p.problem_index, p.title, p.rating,
      cardinality(string_to_array(p.tags, ',')) as tag_count
    from public.problems p
    where p.rating is not null
      and p.tags <> ''
      and p.tags not like '%*special%'
      and string_to_array(p.tags, ',') @> array[p_tag]
  ),
  -- `total` is the same for every row (no partition_by), so it's a valid
  -- constant argument to ntile() even though it's not a literal.
  counted as (
    select *, count(*) over () as total from candidates
  ),
  bucketed as (
    select *, ntile(least(greatest(p_count, 1), total)::int) over (order by rating) as bucket
    from counted
  )
  select distinct on (bucket) id, contest_id, problem_index, title, rating
  from bucketed
  order by bucket, tag_count asc, rating asc;
$$;

comment on function public.academy_practice_problems(text, integer) is
  'Up to p_count problems carrying p_tag, one per rating bucket low to high, each the least-tagged candidate in its bucket.';

grant execute on function public.academy_practice_problems(text, integer) to anon, authenticated;
