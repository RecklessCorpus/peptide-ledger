# SOC bots

Two read-only bots that check the security and privacy promises in `public/privacy.html`, `public/terms.html` and `SECURITY.md`. They never sign in, never read anyone's rows, and never download backups.

| | Promise Guard | Ops Auditor |
|---|---|---|
| Files | `promise-guard.spec.mjs` (local), `live.spec.mjs` (live) | `ops.spec.mjs` |
| Checks | Nothing typed in the app appears in any URL, analytics beacon or request; only expected third-party hosts; no secrets or private files in the repo. Live: HTTPS redirect, HSTS, nosniff, clickjacking protection; `/ics` refuses cross-site POSTs and sends `no-store`; signed-out and garbage-token requests can't read or change `ledger`; sign-in without Turnstile is refused | Docs still state the promises the bots check; newest R2 backup under 26 h old and none older than 29 days (names and dates only); no high/critical code-scanning alert open over 7 days |
| When | Local: every push to `preview-test`. Live: Mondays 09:00 UTC | Daily 08:00 UTC (after the 07:17 backup), and on every push (doc check) |

The disclosed iPhone `/ics` link (data in the URL, only on non-Safari iOS browsers or "Try the other way") is covered by `specs/calendar-privacy.spec.mjs`.

A failure opens (or comments on) a GitHub issue labelled `soc-bot`, with the private hostname replaced by `<live-site>`. Triage with the private incident plan.

**Not automated** (stay on the private quarterly checklist): signed-in two-account isolation test (Turnstile blocks bots), MFA and access review, restore practice, Supabase advisors, breach-notice timing.

## Secrets (GitHub → Settings → Secrets and variables → Actions)

- `SOC_LIVE_URL`: the live site URL (kept out of the repo).
- `SOC_BOT_TOKEN`: a long random string. In Cloudflare (Security → WAF → Custom rules) add a **Skip** rule for requests whose `x-soc-bot` header equals it, skipping Bot Fight Mode / Super Bot Fight Mode and managed rules, so GitHub's servers aren't blocked.
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`: an R2 API token with **Object Read only**, scoped to `peptide-ledger-backups`. Never the Supabase service key.

Without them, those checks are skipped on pushes; scheduled runs fail on missing R2 secrets so a silent gap can't hide.

## Run locally

```
cd tests
npx playwright test -c soc.config.mjs                # local checks
SOC_LIVE_URL=https://… npx playwright test -c soc.config.mjs live
```
