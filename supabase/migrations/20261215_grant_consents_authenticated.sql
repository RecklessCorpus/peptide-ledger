-- Applied to production on 2026-12-15 (migration grant_consents_authenticated).
-- The new table had no table privileges for signed-in users; RLS policies above still limit rows to the owner.
-- No update or delete: consent rows are removed only when the account is deleted (on delete cascade).
grant select, insert on public.consents to authenticated;
