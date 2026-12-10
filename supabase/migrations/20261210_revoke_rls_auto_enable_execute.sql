-- Applied to production on 2026-12-10.
-- rls_auto_enable() is the event-trigger helper behind "ensure_rls" (enables RLS on new public tables).
-- It is never called by the app; event triggers fire regardless of EXECUTE grants.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
