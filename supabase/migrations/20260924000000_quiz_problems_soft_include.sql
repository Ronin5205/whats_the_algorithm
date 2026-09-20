-- include_tags becomes a sort preference instead of a hard filter: a round
-- whose tags (or tags this narrow at this rating) can't fill the requested
-- length on their own now comes back full length anyway, topped up with
-- whatever else is eligible, rather than short. exclude_tags and the rating
-- bounds stay hard filters -- "never this" and "only this range" are meant
-- literally; "prefer this" was never meant to mean "only this, or nothing".
create or replace function public.quiz_problems(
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
    and (coalesce(cardinality(exclude_tags), 0) = 0
         or not (string_to_array(p.tags, ',') && exclude_tags))
    and (rating_min is null or p.rating >= rating_min)
    and (rating_max is null or p.rating <= rating_max)
  -- Problems carrying one of include_tags sort first; problems already
  -- answered correctly still sort last within each of those two tiers, same
  -- tie-break as before.
  order by
    (coalesce(cardinality(include_tags), 0) > 0
     and not (string_to_array(p.tags, ',') && include_tags)),
    (p.id in (select problem_id from solved)),
    random()
  limit least(greatest(n, 1), 50);
$$;

comment on function public.quiz_problems(integer, text[], text[], integer, integer) is
  'Up to 50 quizzable problems matching the rating/exclude filters, tagged with include_tags sorted first and topped up with whatever else is eligible; problems the caller has already answered correctly sort last within each tier.';
