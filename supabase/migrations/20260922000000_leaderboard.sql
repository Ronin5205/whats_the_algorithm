-- The leaderboard. Elo is path-dependent, so up to now it has been folded in
-- the client over the caller's own answer log (src/lib/elo.ts) -- which cannot
-- produce a ranking, because RLS gives a caller no rows but their own, and
-- folding every user's history in a browser would not scale anyway. So the same
-- fold is expressed here as an aggregate and the ranking is computed in SQL.
--
-- The two must agree: START_ELO 1200, K 32, expected score 1/(1+10^((opponent -
-- rating)/400)), unrated problems skipped. Change one, change the other.

-- One guess. `opponent` is the problem's Codeforces rating; when it is null the
-- problem is unrated, which is not an opponent to win or lose against, so the
-- rating passes through untouched -- the `continue` in eloSeries().
create or replace function public.elo_step(
  rating double precision,
  opponent integer,
  correct boolean
)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select case
    when opponent is null then rating
    else rating + 32 * (
      (case when correct then 1 else 0 end)
      - 1 / (1 + power(10, (opponent - rating) / 400))
    )
  end;
$$;

-- Folded over a user's answers in order: elo_fold(rating, correct order by ...).
-- An aggregate rather than a loop so the leaderboard below stays one statement
-- and the planner can group the whole table in a single pass.
create aggregate public.elo_fold(integer, boolean) (
  sfunc = public.elo_step,
  stype = double precision,
  initcond = '1200'
);

-- Rank, identity and rating for everyone who has answered at least one rated
-- problem. security definer on purpose: public.profiles is readable only by its
-- owner, and a leaderboard by definition is not -- so this function is the one
-- window onto other people's rows, and it selects exactly the three columns a
-- leaderboard shows. Nothing else about a profile, and no email, leaves here.
create or replace function public.leaderboard(n integer default 100)
returns table (
  rank integer,
  user_id uuid,
  display_name text,
  avatar_url text,
  elo integer,
  answered integer,
  correct integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with scored as (
    select
      prof.id,
      prof.display_name as name,
      prof.avatar_url as avatar,
      round(
        public.elo_fold(
          prob.rating,
          coalesce(a.selected_tag = a.answer_tag, false)
          order by r.created_at, a.id
        )
      )::integer as elo_value,
      count(*)::integer as answered_count,
      (count(*) filter (where a.selected_tag = a.answer_tag))::integer as correct_count,
      count(*) filter (where prob.rating is not null) as rated_count
    from public.profiles prof
    join public.quiz_rounds r on r.user_id = prof.id
    join public.quiz_answers a on a.round_id = r.id
    join public.problems prob on prob.id = a.problem_id
    group by prof.id, prof.display_name, prof.avatar_url
  )
  select
    (rank() over (order by elo_value desc))::integer,
    id,
    name,
    avatar,
    elo_value,
    answered_count,
    correct_count
  from scored
  -- A user with no rated answer has no rating yet, only the 1200 they started
  -- at, so they are not on the board rather than tied in the middle of it.
  where rated_count > 0
  order by elo_value desc, name
  limit least(greatest(n, 1), 200);
$$;

comment on function public.leaderboard(integer) is
  'Top n players by Elo, with display name and avatar. security definer: reads every profile, returns only the public three columns.';

-- Functions are executable by PUBLIC by default, which would hand the anon key
-- a list of every display name and avatar on the site. Signing in is the price
-- of seeing who else is playing.
revoke execute on function public.leaderboard(integer) from public;
grant execute on function public.leaderboard(integer) to authenticated;
