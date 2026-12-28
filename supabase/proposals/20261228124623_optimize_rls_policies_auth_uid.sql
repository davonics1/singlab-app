-- PROPOSED — NOT APPLIED. Prepared 2026-12-28, pending owner review.
--
-- Addresses the six Supabase advisor warnings of type
-- "auth_uid" (RLS performance: auth.uid() evaluated per row) on the six
-- user-ownership policies of public.learning_activity and
-- public.saved_music_items. Wrapping auth.uid() in a scalar subquery,
-- (select auth.uid()), lets PostgreSQL evaluate it once per statement as
-- an InitPlan instead of once per row. Policy semantics are unchanged:
-- same policy names, commands, roles and user_id comparisons.

alter policy "Users can view their own learning activity"
  on public.learning_activity
  using ((select auth.uid()) = user_id);

alter policy "Users can insert their own learning activity"
  on public.learning_activity
  with check ((select auth.uid()) = user_id);

alter policy "Users can view their own saved music"
  on public.saved_music_items
  using ((select auth.uid()) = user_id);

alter policy "Users can save their own music"
  on public.saved_music_items
  with check ((select auth.uid()) = user_id);

alter policy "Users can update their own saved music"
  on public.saved_music_items
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Users can delete their own saved music"
  on public.saved_music_items
  using ((select auth.uid()) = user_id);
