import { defineConfig, devices } from '@playwright/test';

// QA bots (see qa/README.md). Same offline local server as the main tests.
export default defineConfig({
  testDir: './qa',
  fullyParallel: true,
  timeout: 60_000,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'qa-results.json' }], ['html', { open: 'never', outputFolder: 'qa-report' }]],
  use: { ...(process.env.PW_CHROME ? { launchOptions: { executablePath: process.env.PW_CHROME } } : {}), baseURL: 'http://127.0.0.1:4173', ...devices['Pixel 7'], timezoneId: 'America/New_York', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: 'node serve.mjs', url: 'http://127.0.0.1:4173/', reuseExistingServer: !process.env.CI },
});
