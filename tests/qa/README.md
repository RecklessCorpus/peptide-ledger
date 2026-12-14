# QA bots

Two automated testers that try to break the app **in guest mode**, against the same local, offline copy of `public/` as the main tests. They never touch the live site, real accounts or real data. Sign-in is covered only with mocked Supabase responses.

| | Breaker (`breaker.spec.mjs`, `session.spec.mjs`) | Monkey (`monkey.spec.mjs`) |
|---|---|---|
| What | Scripted attacks: junk numbers, overdraw, double taps, Back button, XSS in names, small screens, corrupted storage, expired sign-in | Random taps and typing, seeded so any failure can be replayed |
| Checks | No page or console errors, no NaN/Infinity/undefined on screen, saved amounts are finite and not negative, injected HTML never runs | Same checks every 10 steps |
| When | Every push to `preview-test` | Nightly 08:30 UTC, or Actions → QA bots → Run workflow |

A failing run opens (or comments on) a GitHub issue labelled `qa-bot`, with the error, the run link and how to replay it.

Tests for open bugs are marked with `knownBug(n)`: they are expected to fail until the fix lands. When one starts passing, the run flags it; remove the line and close the issue.

## Run locally

```
cd tests
npm ci
npx playwright install chromium
npx playwright test -c qa.config.mjs                 # both bots
npx playwright test -c qa.config.mjs breaker session  # Breaker only
MONKEY_SEED=2080100 MONKEY_STEPS=300 npx playwright test -c qa.config.mjs monkey
```

`MONKEY_RUNS` (default 3) sets how many seeded runs, starting at `MONKEY_SEED` (default: a new seed each day).
