-- Applied to production on 2026-12-15 (migration create_consents).
-- Sync consent records: the app needs a 'health' row for its current CONSENT_VERSION before it syncs.
create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('health','terms')),
  version text not null,
  created_at timestamptz not null default now()
);
create index on public.consents (user_id);
alter table public.consents enable row level security;
revoke all on public.consents from anon;
create policy consents_select on public.consents for select
  to authenticated using (user_id = (select auth.uid()));
create policy consents_insert on public.consents for insert
  to authenticated with check (user_id = (select auth.uid()));
