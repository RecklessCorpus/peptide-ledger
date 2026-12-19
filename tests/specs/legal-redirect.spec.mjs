import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/worker.js', import.meta.url), 'utf8');
const { default: worker } = await import('data:text/javascript,' + encodeURIComponent(src));
const env = { ASSETS: { fetch: async () => new Response('asset') } };

for (const path of ['/data-deletion', '/data-deletion.html']) {
  test(`worker redirects ${path} to the health data policy`, async () => {
    const r = await worker.fetch(new Request('https://example.test' + path), env);
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toBe('https://example.test/health-data#delete');
  });
}
