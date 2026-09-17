-- Supabase grants the `anon` role table privileges by default, so the new
-- account tables were reachable by the anon key even though RLS (whose policies
-- are all `to authenticated`) returned nothing. Drop the privilege as well, so
-- a future policy written without a role clause can't accidentally open them.
revoke all on public.profiles from anon;
revoke all on public.quiz_rounds from anon;
revoke all on public.quiz_answers from anon;
revoke all on public.user_tag_accuracy from anon;
