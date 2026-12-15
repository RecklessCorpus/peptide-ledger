# Peptide Ledger: working rules

- This repo is a static site: `public/index.html` plus assets, deployed by Cloudflare on every push to `main`.
- **Every change the owner asks for must bump `APP_VERSION`** (top of the script in `public/index.html`, shown as "vX.Y" next to the app title) **and add a matching entry at the top of `CHANGELOG.md`.** Use a minor bump (1.6 to 1.7) for features and a patch-style bump (1.6 to 1.6.1) for small fixes. Do this in the same commit as the change, so the version on screen always shows which build is live.
- Run the browser tests in `tests/` (see tests/README.md; CI runs them on every push to `preview-test`) before pushing, and keep the Supabase URL and publishable key as they are. Never add a secret or service-role key.
- Beta tag: `IS_BETA` near `APP_VERSION` in `public/index.html`. When the owner says "remove beta", set it to false and delete the Beta line at the top of `README.md`, and update `supabase/email-templates/invite-user.html` to drop "beta" (subject comment and heading text), then give the owner the new template and subject to paste into Supabase → Invite user. Also set `SIGNUPS_OPEN` to true and remind the owner to turn **Allow new users to sign up** back on in Supabase (Authentication → Sign In / Providers) in the same release.
- Beta URL cleanup (same "remove beta" release, once the launch domain is live): the beta URL `peptideledger.recklesscorpus.com` stays in these public files until launch, then switches to the launch domain: `README.md` (privacy policy link), `public/terms.html` (drop the "Beta testing site" line), and the logo/"Open the app" links in `supabase/email-templates/confirm-signup.html`, `invite-user.html` and `reset-password.html` (give the owner the updated templates to paste into Supabase). Then `grep -rni "beta\|peptideledger.recklesscorpus" README.md public supabase` and remove every remaining beta reference users can see.
- Keep the quick start guide (`public/guide.html`, linked from More → About → Help) up to date: when a change adds, removes or renames something users see, update the guide in the same commit and set its "for vX.Y" line to the new version. The Claude doc copy is retired.

## Database changes (Supabase)
- Every database change (policies, grants, functions, tables) goes through a named migration (`apply_migration`, snake_case name), never ad-hoc SQL in the dashboard.
- In the same release, save the same SQL as `supabase/migrations/YYYYMMDD_<name>.sql` with an "Applied to production on <date>" comment, bump `APP_VERSION` (patch) and add a CHANGELOG line, even when users see no change ("no user impact").
- Before changing RLS, read the current policies (`pg_policies`). Change them in place with `alter policy` (no drop/create gap). Policies use `(select auth.uid())` and target `authenticated`, never `public`/`anon`.
- Test with a throwaway fake user inside a rolled-back transaction. Never read real users' rows to test.
- After any DB change, re-run the Supabase Security and Performance advisors and report the result.
- Never `GRANT ... TO anon` on `public.ledger`, even when an error hint suggests it.
- Known, intended advisor warnings: `delete_my_account()` (SECURITY DEFINER, deletes only `auth.uid()`); leaked password protection is off (Pro-only).
- Log lookups (`query_logs`, dashboard Logs/Reports) count against the free plan's Log Query quota: use them only to debug a real alert or bug, with the shortest time window that works, never as a routine check after changes. The advisors are fine.
- Supabase "DB error" alerts: check postgres_logs/edge_logs first. A 42501 from `anon` on ledger means a request had no session (issue #8), not an attack.

## Git
- Other chats push to `main` too: always `git pull --ff-only` before committing, and never force-push.
