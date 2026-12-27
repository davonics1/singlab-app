-- Restrict user-owned data tables to the authenticated operations supported by their RLS policies.
-- Preserve service_role access and all existing rows.

REVOKE ALL PRIVILEGES ON TABLE public.learning_activity FROM anon, authenticated, public;
GRANT SELECT, INSERT ON TABLE public.learning_activity TO authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.saved_music_items FROM anon, authenticated, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.saved_music_items TO authenticated;

-- This function is invoked by the internal DDL event trigger, not through the Data API.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon, authenticated, public;
