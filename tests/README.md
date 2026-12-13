# Browser tests

Playwright tests for the app in `public/`. They load the app from a tiny local server with seeded test data, stay offline (no Supabase, no Turnstile), and check what the screens show and what the app saves.

They run in GitHub Actions on every push to `preview-test` and on pull requests to `main` (see `.github/workflows/browser-tests.yml`).

Run locally:

```
cd tests
npm ci
npx playwright install chromium
npx playwright test
```

Not covered: sign-in and sync (Turnstile only works on the live hostname).
