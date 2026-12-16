// Promise Guard (local): checks the app keeps its privacy promises, offline, in guest mode.
// Privacy policy: Web Analytics "receives nothing you enter in the app"; no health data in web addresses.
// The one disclosed exception, the iPhone calendar /ics link, is covered by specs/calendar-privacy.spec.mjs.
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp, vial, dose } from '../specs/helpers.mjs';

const MARK = ['ZqxPeptideMark', 'ZqxNoteMark', 'ZqxSiteMark', '4321'];

test('nothing typed in the app appears in any request URL, analytics beacon or request body', async ({ page }) => {
  const reqs = [];
  page.setDefaultTimeout(3000);
  page.on('request', (r) => reqs.push({ url: r.url(), body: r.postData() || '' }));
  const v = vial('m1', MARK[0], 20, 2);
  await openApp(page, { vials: [v], doses: [dose('d1', v, 4321, { note: MARK[1], site: MARK[2] })] });
  await page.selectOption('#lVial', 'm1');
  await page.fill('#lAmt', '4321');
  await page.fill('#lNote', MARK[1]);
  await page.click('#lGo');
  for (const t of ['history', 'vials', 'plan', 'progress', 'more', 'log']) {
    await page.keyboard.press('Escape');
    await page.click(`[data-tab="${t}"]`, { timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(200);
  }
  await page.reload();
  await page.waitForTimeout(500);
  const leaks = reqs.filter((r) => MARK.some((m) => decodeURIComponent(r.url).includes(m) || r.body.includes(m)));
  expect(leaks.map((r) => r.url), 'typed data left the device').toEqual([]);
  expect(page.url()).not.toMatch(new RegExp(MARK.join('|')));
});

test('only the Cloudflare beacon and Supabase/Turnstile hosts are contacted from the app page', async ({ page }) => {
  const hosts = new Set();
  page.on('request', (r) => { const h = new URL(r.url()).host; if (h !== '127.0.0.1:4173') hosts.add(h); });
  await openApp(page, {});
  for (const t of ['history', 'vials', 'plan', 'progress', 'more']) await page.click(`[data-tab="${t}"]`, { timeout: 2000 }).catch(() => {});
  const allowed = /^(static\.cloudflareinsights\.com|cloudflareinsights\.com|cstqyyrgwnvvxhmkkbtp\.supabase\.co|challenges\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com)$/;
  expect([...hosts].filter((h) => !allowed.test(h)), 'unexpected third-party host (update privacy.html if intended)').toEqual([]);
});

// Repo hygiene: the only Supabase key in the code is the publishable one; no secret-looking strings.
const root = fileURLToPath(new URL('../../', import.meta.url));
const SKIP = /^(\.git|node_modules|tests\/node_modules|tests\/test-results|tests\/qa-report|tests\/playwright-report)(\/|$)|\.(png|jpg|ico|gz|woff2?)$/;
function* files(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n), rel = relative(root, p);
    if (SKIP.test(rel)) continue;
    if (statSync(p).isDirectory()) yield* files(p); else yield rel;
  }
}
test('no secrets or service-role keys in the repo', () => {
  const bad = [
    [/sb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase secret key'],
    [/eyJhbGciOi[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]*cm9sZSI6InNlcnZpY2Vfcm9sZS[A-Za-z0-9_-]*/, 'service_role JWT'],
    [/-----BEGIN (RSA |EC )?PRIVATE KEY-----/, 'private key'],
    [/AKIA[0-9A-Z]{16}/, 'AWS key'],
    [/gh[pousr]_[A-Za-z0-9]{36}/, 'GitHub token'],
    [/0x4AAAAAAA[A-Za-z0-9_-]{10,}.*secret/i, 'Turnstile secret'],
  ];
  const hits = [];
  for (const f of files(root)) {
    const s = readFileSync(join(root, f), 'utf8');
    for (const [re, what] of bad) if (re.test(s)) hits.push(`${f}: ${what}`);
  }
  expect(hits).toEqual([]);
});

test('private files never reach the public repo', () => {
  const names = [...files(root)].map((f) => f.toLowerCase());
  const priv = names.filter((f) => /beta-testers|incident-response-plan|incident-log|security-checklist|backup-setup/.test(f));
  expect(priv).toEqual([]);
});
