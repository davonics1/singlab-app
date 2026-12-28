-- Optimize the six user-ownership RLS policies with (select auth.uid()).
--
-- Addresses the Supabase advisor warnings of type "auth_uid" (RLS
-- performance: auth.uid() evaluated once per row). Wrapping auth.uid()
-- in a scalar subquery lets PostgreSQL evaluate it once per statement
-- as an InitPlan instead. Policy semantics are unchanged: same policy
-- names, commands, roles ({authenticated}) and user_id comparisons —
-- only the expression form changes. ALTER POLICY (not DROP/CREATE) is
-- used so nothing else about the policies can drift.
--
-- Supersedes supabase/proposals/20261228124623_optimize_rls_policies_auth_uid.sql.
--
-- Status: prepared and TESTED, not yet applied to production.
-- Tested 2026-12-26 in a rolled-back transaction against the live
-- project: all six expressions rewritten (pg_policies shows
-- "(SELECT auth.uid() AS uid)"), owner visibility/insert/update/delete
-- behaviour verified as the authenticated role, a second user's
-- visibility = 0 rows with insert blocked and update/delete affecting
-- 0 rows, owner reassigning a row to another user blocked by WITH
-- CHECK. Production confirmed untouched afterwards (0 policies in
-- subquery form, row counts unchanged).
--
-- To apply: `supabase db push` (or paste into the SQL editor), then
-- re-run the security advisor — the six auth_uid warnings should clear.
-- To roll back: re-run the same ALTER POLICY statements with plain
-- (auth.uid() = user_id).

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
