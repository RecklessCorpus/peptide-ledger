-- Applied to production on 2026-12-10.
-- Evaluate auth.uid() once per query (Performance Advisor: auth_rls_initplan)
-- and scope the ledger policies to signed-in users only.
alter policy "own select" on public.ledger to authenticated using ((select auth.uid()) = user_id);
alter policy "own insert" on public.ledger to authenticated with check ((select auth.uid()) = user_id);
alter policy "own update" on public.ledger to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "own delete" on public.ledger to authenticated using ((select auth.uid()) = user_id);
