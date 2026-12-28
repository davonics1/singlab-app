-- Reconstructed on 2026-12-28 from the live project (etshzvthawsdokvesgos).
--
-- Provenance: the statements below are the recorded originals stored in
-- supabase_migrations.schema_migrations for version 20261227124244
-- (name: allow_audio_video_in_saved_music_items,
--  created_by: davonics1@gmail.com), cross-checked against the live
-- pg_constraint definition of saved_music_items_item_type_check.
-- They were already applied to production on 2026-12-27; this file exists
-- so the repository history matches the remote history
-- (`supabase migration list --linked`) and fresh environments replay the
-- migrations in order. Do not edit the statements.
--
-- Precondition: public.saved_music_items and the
-- saved_music_items_item_type_check constraint already exist (both tables
-- predate the migration history; they were created outside migrations).

alter table public.saved_music_items drop constraint saved_music_items_item_type_check;

alter table public.saved_music_items add constraint saved_music_items_item_type_check check (item_type = ANY (ARRAY['chord_progression'::text, 'chord'::text, 'scale'::text, 'audio'::text, 'video'::text]));
