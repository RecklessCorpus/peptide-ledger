import { defineConfig, devices } from '@playwright/test';

// Security/compliance bots (see soc/README.md).
//   Promise Guard (local): runs against the offline copy of public/, like the QA bots.
//   Live checks and Ops Auditor: read-only HTTP checks; skipped unless their env vars are set.
export default defineConfig({
  testDir: './soc',
  timeout: 60_000,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'soc-results.json' }]],
  use: { ...(process.env.PW_CHROME ? { launchOptions: { executablePath: process.env.PW_CHROME } } : {}), baseURL: 'http://127.0.0.1:4173', ...devices['Pixel 7'], timezoneId: 'America/New_York' },
  webServer: { command: 'node serve.mjs', url: 'http://127.0.0.1:4173/', reuseExistingServer: !process.env.CI },
});
