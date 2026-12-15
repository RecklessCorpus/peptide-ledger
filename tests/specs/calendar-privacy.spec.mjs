// Calendar export privacy.
// Android and computers: the .ics file is built and saved on the device; no request carries schedule data.
// iPhone/iPad: iOS only opens Add to Calendar for an https response, so the file goes to /ics inside the link.
// That link must hold no peptide names or doses unless the user ticks the box, and never schedule notes.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openApp, day } from './helpers.mjs';

const sched = { id: 's1', name: 'SecretPeptideXYZ', mcg: 777, days: [0, 1, 2, 3, 4, 5, 6], time: '08:00', start: day(0), end: '', note: 'PrivateNoteQQQ', active: true };
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

test('Computer: builds the .ics on the device and makes no request carrying schedule data', async ({ page }) => {
  const urls = [];
  page.on('request', (r) => urls.push(r.url() + ' ' + (r.postData() || '')));
  await openApp(page, { schedules: [sched], hash: 'plan', prefs: { pt: 'sched' } });
  await page.click('#calBtn');
  await expect(page.locator('#ceNamed')).not.toBeChecked();
  await page.check('#ceNamed');
  const dl = page.waitForEvent('download');
  await page.click('#ceGo');
  const file = await dl;
  expect(file.suggestedFilename()).toBe('peptide-ledger-reminders.ics');
  const body = readFileSync(await file.path(), 'utf8');
  expect(body).toContain('BEGIN:VCALENDAR');
  expect(body).toContain('SecretPeptideXYZ');
  const leaks = urls.filter((u) => /\/ics|SecretPeptideXYZ|777|PrivateNoteQQQ|BEGIN%3AVCALENDAR|QkVHSU46VkNBTEVOREFS/i.test(u));
  expect(leaks).toEqual([]);
  expect(page.url()).not.toContain('/ics');
});

async function iosIcs(browser, tick) {
  const ctx = await browser.newContext({ userAgent: IOS_UA });
  const page = await ctx.newPage();
  await openApp(page, { schedules: [sched], hash: 'plan', prefs: { pt: 'sched' } });
  let link = '';
  await page.route('**/ics?*', (r) => { link = r.request().url(); r.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' }); });
  await page.click('#calBtn');
  await expect(page.locator('#sheetBody')).toContainText('(sent through the app’s server)');
  await expect(page.locator('#ceNamed')).not.toBeChecked();
  if (tick) await page.check('#ceNamed');
  await page.click('#ceGo');
  await expect.poll(() => link).toContain('/ics?d=');
  await ctx.close();
  const d = new URL(link).searchParams.get('d').replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(d, 'base64').toString('utf8');
}

test('iPhone default: /ics link has no names, doses or notes', async ({ browser }) => {
  const ics = await iosIcs(browser, false);
  expect(ics).toContain('BEGIN:VCALENDAR');
  expect(ics).toContain('Scheduled dose');
  expect(ics).not.toMatch(/SecretPeptideXYZ|777|PrivateNoteQQQ/);
});

test('iPhone ticked: /ics link has names and doses, never notes', async ({ browser }) => {
  const ics = await iosIcs(browser, true);
  expect(ics).toContain('SecretPeptideXYZ');
  expect(ics).toMatch(/777/);
  expect(ics).not.toContain('PrivateNoteQQQ');
});
