// Bot 1, "Breaker": what happens when a saved sign-in has expired.
// Fully mocked: no real Supabase account or request. A fake expired session sits in storage,
// token refresh answers 400, and the ledger answers like RLS does for a request with no valid session.
import { test, expect } from '@playwright/test';

const REF = 'cstqyyrgwnvvxhmkkbtp';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const past = Math.floor(Date.now() / 1000) - 3600;
const fakeJwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: '00000000-0000-4000-8000-00000000qa01'.slice(0, 36), exp: past, role: 'authenticated' })}.sig`;
const session = { access_token: fakeJwt, refresh_token: 'qa-fake-refresh', token_type: 'bearer', expires_in: 3600, expires_at: past,
  user: { id: '00000000-0000-4000-8000-000000000a01', email: 'qa-bot@example.invalid', aud: 'authenticated', role: 'authenticated' } };

for (const mode of ['rejected', 'network-fail', 'server-error']) test(`[${mode}] expired sign-in stops syncing and asks to sign in again (no ledger calls without a session)`, async ({ page }) => {
  const calls = { ledger: 0, refresh: 0 };
  await page.route('**/*', async (r) => {
    const u = r.request().url();
    if (u.startsWith('http://127.0.0.1:4173/')) return r.continue();
    if (u.includes(`${REF}.supabase.co/auth/v1/token`)) { calls.refresh++; if (mode === 'network-fail') return r.abort('internetdisconnected'); if (mode === 'server-error') return r.fulfill({ status: 503, body: 'upstream' }); return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }) }); }
    if (u.includes(`${REF}.supabase.co/rest/v1/ledger`)) { calls.ledger++; return r.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: '42501', message: 'permission denied for table ledger' }) }); }
    if (u.includes('.supabase.co/')) return r.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    return r.abort();
  });
  await page.clock.install();
  await page.addInitScript(([k, s]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem('vial-ledger-ack-v3', JSON.stringify({ terms: '2026-12-11', t: new Date().toISOString() }));
  }, [`sb-${REF}-auth-token`, session]);
  await page.goto('/');
  await page.waitForFunction(() => /^v\d/.test((document.getElementById('ver') || {}).textContent || ''));
  await page.clock.runFor(5 * 60_000); // five minutes of polling
  await page.waitForTimeout(500);
  expect(calls.ledger, `app called the ledger ${calls.ledger} times with no valid session (refresh attempts: ${calls.refresh})`).toBe(0);
  await expect(page.locator('#signinBtn')).toBeVisible();
});

// Same, but the sign-in was fine when the app opened and expires while it stays open (phone asleep, tab in background).
// The mock ledger answers like Supabase: 200 for a token still in date, 401/42501 once its exp has passed.
for (const mode of ['rejected', 'network-fail']) test(`[${mode}] sign-in that expires mid-session stops hitting the ledger`, async ({ page }) => {
  const bad = { ledger: 0, refresh: 0 };
  const exp = Math.floor(Date.now() / 1000) + 120;
  const live = { ...session, expires_at: exp, access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: session.user.id, exp, role: 'authenticated' })}.sig` };
  await page.route('**/*', async (r) => {
    const u = r.request().url();
    if (u.startsWith('http://127.0.0.1:4173/')) return r.continue();
    if (u.includes(`${REF}.supabase.co/auth/v1/token`)) {
      bad.refresh++;
      if (mode === 'network-fail') return r.abort('internetdisconnected');
      return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }) });
    }
    if (u.includes(`${REF}.supabase.co/rest/v1/ledger`)) {
      const tok = ((await r.request().headerValue('authorization')) || '').replace(/^Bearer /, '');
      let tExp = 0; try { tExp = JSON.parse(Buffer.from(tok.split('.')[1], 'base64url')).exp || 0; } catch {}
      const now = await page.evaluate(() => Date.now() / 1000).catch(() => Infinity);
      // 60 s grace: the fake clock races ahead while a request is in flight
      if (tExp + 60 > now) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      bad.ledger++;
      return r.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: '42501', message: 'permission denied for table ledger' }) });
    }
    if (u.includes('.supabase.co/')) return r.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    return r.abort();
  });
  await page.clock.install();
  await page.addInitScript(([k, s]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem('vial-ledger-ack-v3', JSON.stringify({ terms: '2026-12-11', t: new Date().toISOString() }));
  }, [`sb-${REF}-auth-token`, live]);
  await page.goto('/');
  await page.waitForFunction(() => /^v\d/.test((document.getElementById('ver') || {}).textContent || ''));
  // token dies at 2 min; watch 5 more. Small steps so the fake clock never races far ahead of a request in flight.
  for (let i = 0; i < 84; i++) await page.clock.runFor(5_000);
  await page.waitForTimeout(500);
  expect(bad.ledger, `the app called the ledger ${bad.ledger} times with an expired sign-in (refresh attempts: ${bad.refresh})`).toBe(0);
  // Refresh rejected: signed out here, sign-in offered. Network down: stays signed in, waits quietly.
  if (mode === 'rejected') await expect(page.locator('#signinBtn')).toBeVisible();
});
