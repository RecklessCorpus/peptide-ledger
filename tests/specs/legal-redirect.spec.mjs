import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/worker.js', import.meta.url), 'utf8');
const { default: worker } = await import('data:text/javascript,' + encodeURIComponent(src));

const env = { ASSETS: { fetch: async () => new Response('asset') } };
const cases = {
  '/health-data': 'https://recklessapps.com/health-data',
  '/health-data.html': 'https://recklessapps.com/health-data',
  '/data-deletion': 'https://recklessapps.com/health-data#delete',
  '/data-deletion.html': 'https://recklessapps.com/health-data#delete',
};
for (const [path, to] of Object.entries(cases)) {
  test(`worker redirects ${path}`, async () => {
    const r = await worker.fetch(new Request('https://example.test' + path), env);
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toBe(to);
  });
}
