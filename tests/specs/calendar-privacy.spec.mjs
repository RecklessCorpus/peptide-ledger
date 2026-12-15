// Calendar export must never send schedule contents (peptide names, doses) to any server or put them in a URL.
import { test, expect } from '@playwright/test';
import { openApp, day } from './helpers.mjs';

const sched = { id: 's1', name: 'SecretPeptideXYZ', mcg: 777, days: [0, 1, 2, 3, 4, 5, 6], time: '08:00', start: day(0), end: '', note: '', active: true };

test('Add to calendar builds the .ics on the device and makes no request carrying schedule data', async ({ page }) => {
  const urls = [];
  page.on('request', (r) => urls.push(r.url() + ' ' + (r.postData() || '')));
  await openApp(page, { schedules: [sched], hash: 'plan', prefs: { pt: 'sched' } });
  await page.click('#calBtn');
  const dl = page.waitForEvent('download');
  await page.click('#ceGo');
  const file = await dl;
  expect(file.suggestedFilename()).toBe('peptide-ledger-reminders.ics');
  const body = require_text(await file.path());
  expect(body).toContain('BEGIN:VCALENDAR');
  expect(body).toContain('SecretPeptideXYZ');
  const leaks = urls.filter((u) => /\/ics|SecretPeptideXYZ|777|BEGIN%3AVCALENDAR|QkVHSU46VkNBTEVOREFS/i.test(u));
  expect(leaks).toEqual([]);
  expect(page.url()).not.toContain('/ics');
});

test('Only iPhone/iPad uses the /ics link, and the sheet discloses it', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
  expect(src).toMatch(/if\(ios&&b64\.length<=16000\)\{location\.href=location\.origin\+'\/ics\?d='/);
  expect(src).toMatch(/briefly passes through the app.{1,8}s server in a web link/);
});

import { readFileSync } from 'node:fs';
function require_text(p) { return readFileSync(p, 'utf8'); }
