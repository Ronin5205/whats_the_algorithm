-- Accounts. The quiz itself stays anonymous (public.problems keeps its "Public
-- read access" policy); everything here only exists to let a signed-in user keep
-- a history, so every object is granted to `authenticated` and never to `anon`.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Own profile is readable"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Own profile is writable"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- The row is seeded by the trigger below, not by the client: a client-side
-- insert would race email confirmation (no session yet => no auth.uid()), so
-- there is deliberately no insert policy.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(new.email, '@', 1)
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- One finished round.
create table public.quiz_rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  length integer not null check (length > 0),
  score integer not null check (score >= 0 and score <= length),
  created_at timestamptz not null default now()
);

alter table public.quiz_rounds enable row level security;

-- Append-only: no update or delete policy.
create policy "Own rounds are readable"
  on public.quiz_rounds for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Own rounds are insertable"
  on public.quiz_rounds for insert to authenticated
  with check ((select auth.uid()) = user_id);

create index quiz_rounds_user_created_idx
  on public.quiz_rounds (user_id, created_at desc);

-- One question within a round. Kept per-question (rather than just the score)
-- so the dashboard can break accuracy down by tag.
create table public.quiz_answers (
  id bigint generated always as identity primary key,
  round_id uuid not null references public.quiz_rounds (id) on delete cascade,
  problem_id text not null references public.problems (id) on delete cascade,
  answer_tag text not null,
  selected_tag text
);

alter table public.quiz_answers enable row level security;

-- Ownership lives on the parent round; quiz_rounds_user_created_idx and the
-- primary key make this lookup an index scan.
create policy "Own answers are readable"
  on public.quiz_answers for select to authenticated
  using (
    exists (
      select 1 from public.quiz_rounds r
      where r.id = round_id and r.user_id = (select auth.uid())
    )
  );

create policy "Own answers are insertable"
  on public.quiz_answers for insert to authenticated
  with check (
    exists (
      select 1 from public.quiz_rounds r
      where r.id = round_id and r.user_id = (select auth.uid())
    )
  );

create index quiz_answers_round_idx on public.quiz_answers (round_id);

-- Per-tag accuracy for the dashboard. security_invoker keeps the caller's RLS
-- in force, so this only ever aggregates the caller's own answers.
create view public.user_tag_accuracy
with (security_invoker = true) as
  select
    answer_tag as tag,
    count(*) as asked,
    count(*) filter (where selected_tag = answer_tag) as correct
  from public.quiz_answers
  group by answer_tag;

grant select, update on public.profiles to authenticated;
grant select, insert on public.quiz_rounds to authenticated;
grant select, insert on public.quiz_answers to authenticated;
grant select on public.user_tag_accuracy to authenticated;
