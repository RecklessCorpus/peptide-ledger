// Promise Guard (live): read-only checks of the deployed site and Supabase. No accounts, no user data.
// Runs only when SOC_LIVE_URL is set (a GitHub secret, so the beta URL stays out of the repo).
import { test, expect } from '@playwright/test';

const LIVE = (process.env.SOC_LIVE_URL || '').replace(/\/$/, '');
const SB = 'https://cstqyyrgwnvvxhmkkbtp.supabase.co';
const KEY = 'sb_publishable_AdGZz1sU1ueyk_6oS3Q5FQ_M6QMVTF9'; // public, same as the app
test.skip(!LIVE, 'SOC_LIVE_URL not set');
// Cloudflare's bot protection blocks GitHub's servers. A WAF skip rule matching this header (value = SOC_BOT_TOKEN secret) lets the bot through.
const BOT = process.env.SOC_BOT_TOKEN ? { 'x-soc-bot': process.env.SOC_BOT_TOKEN } : {};
// Bot Fight Mode (kept on by choice, Dec 18) challenges GitHub's servers and can't be skipped on the free plan.
// When Cloudflare answers with a challenge, skip the site checks instead of failing. The Supabase checks below still run.
let challenged = null;
async function siteReachable(request) {
  if (challenged === null) {
    const r = await request.get(LIVE + '/privacy.html', { headers: BOT, failOnStatusCode: false });
    challenged = r.status() === 403 && /challenge/i.test(r.headers()['cf-mitigated'] || '');
  }
  test.skip(challenged, 'Cloudflare Bot Fight Mode challenged the bot (expected on the free plan)');
}

test('https only, with security headers', async ({ request }) => {
  await siteReachable(request);
  const http = await request.get(LIVE.replace(/^https:/, 'http:') + '/', { maxRedirects: 0, failOnStatusCode: false, headers: BOT });
  expect([301, 302, 307, 308]).toContain(http.status());
  expect(http.headers().location || '').toMatch(/^https:/);
  const r = await request.get(LIVE + '/', { headers: BOT });
  expect(r.status()).toBe(200);
  const h = r.headers();
  expect(h['strict-transport-security'], 'HSTS').toBeTruthy();
  expect(h['x-content-type-options'], 'nosniff').toBe('nosniff');
  const frames = /frame-ancestors/.test(h['content-security-policy'] || '') || /deny|sameorigin/i.test(h['x-frame-options'] || '');
  expect(frames, 'clickjacking protection (CSP frame-ancestors or X-Frame-Options)').toBe(true);
});

test('/ics: refuses cross-site POSTs, stores nothing, sends no-store', async ({ request }) => {
  await siteReachable(request);
  const ics = Buffer.from('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n').toString('base64url');
  const cross = await request.post(LIVE + '/ics', { form: { d: ics }, headers: { ...BOT, origin: 'https://evil.example' }, failOnStatusCode: false });
  expect(cross.status()).toBe(403);
  const same = await request.post(LIVE + '/ics', { form: { d: ics }, headers: { ...BOT, origin: LIVE }, failOnStatusCode: false });
  expect(same.status()).toBe(200);
  expect(same.headers()['cache-control']).toContain('no-store');
  expect(await request.fetch(LIVE + '/ics', { method: 'PUT', failOnStatusCode: false, headers: BOT }).then((r) => r.status())).toBe(405);
});

test('privacy, terms and guide pages are live', async ({ request }) => {
  await siteReachable(request);
  for (const p of ['/privacy.html', '/terms.html', '/guide.html']) expect((await request.get(LIVE + p, { headers: BOT })).status(), p).toBe(200);
});

const rest = (request, method, extra = {}) => request.fetch(SB + '/rest/v1/ledger' + (extra.q || '?select=*&limit=1'), {
  method, failOnStatusCode: false,
  headers: { apikey: KEY, 'content-type': 'application/json', ...(extra.auth ? { authorization: 'Bearer ' + extra.auth } : {}) },
  data: extra.data,
});
test('signed-out requests cannot read or change ledger data', async ({ request }) => {
  const sel = await rest(request, 'GET');
  const rows = sel.ok() ? await sel.json() : [];
  expect(rows.length, 'anon select must return nothing').toBe(0);
  expect((await rest(request, 'POST', { data: { key: 'soc-probe', data: {} } })).ok(), 'anon insert').toBe(false);
  // update/delete with an always-false filter: must be refused or touch 0 rows, never real rows
  for (const m of ['PATCH', 'DELETE']) {
    const r = await rest(request, m, { q: '?key=eq.__soc_probe_never__', data: m === 'PATCH' ? { data: {} } : undefined });
    if (r.ok()) expect(await r.text(), m).toMatch(/^(\[\])?$/); else expect(r.status(), m).toBeGreaterThanOrEqual(400);
  }
});
test('a garbage token is refused', async ({ request }) => {
  const r = await rest(request, 'GET', { auth: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.bad' });
  expect(r.status()).toBe(401);
});
test('Turnstile: sign-in without a human-check token is refused', async ({ request }) => {
  const r = await request.post(SB + '/auth/v1/token?grant_type=password', {
    headers: { apikey: KEY }, data: { email: 'soc-probe@example.invalid', password: 'not-a-real-password-1' }, failOnStatusCode: false,
  });
  expect(r.ok()).toBe(false);
  expect(await r.text(), 'should fail on captcha, not on the password').toMatch(/captcha/i);
});
