-- Which academy articles a user has marked as read. One row per (user, tag);
-- absence is "not completed", so unmarking is a delete rather than a flag.
--
-- `tag` is free text on purpose: the tag vocabulary lives in the client
-- (src/lib/tags.ts) and has no table to reference. A row for a tag that later
-- disappears from that list is simply never shown.
create table public.academy_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  tag text not null check (tag <> ''),
  completed_at timestamptz not null default now(),
  primary key (user_id, tag)
);

alter table public.academy_progress enable row level security;

-- The primary key's leading column is user_id, so every one of these policies
-- is an index scan and no separate index is needed.
create policy "Own progress is readable"
  on public.academy_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Own progress is insertable"
  on public.academy_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Unlike the quiz history, this one is not append-only: marking an article as
-- unread again is a normal thing to want.
create policy "Own progress is deletable"
  on public.academy_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.academy_progress to authenticated;

-- Supabase grants `anon` table privileges by default; drop them so a future
-- policy written without a role clause can't accidentally open the table.
revoke all on public.academy_progress from anon;
