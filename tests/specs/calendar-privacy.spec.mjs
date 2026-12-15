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

test('The retired /ics endpoint is not served by the app code', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
  expect(src).not.toMatch(/\/ics\?d=/);
  const w = fs.readFileSync(new URL('../../src/worker.js', import.meta.url), 'utf8');
  expect(w).toMatch(/status: 410/);
  expect(w).not.toMatch(/searchParams\.get\("d"\)/);
});

import { readFileSync } from 'node:fs';
function require_text(p) { return readFileSync(p, 'utf8'); }
