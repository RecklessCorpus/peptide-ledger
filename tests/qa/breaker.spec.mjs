// Bot 1, "Breaker": scripted attempts to break the app in guest mode.
// Each test does something a tired or curious user might do, then checks the app stayed sane.
import { test, expect } from '@playwright/test';
import { openApp, vial, dose, saved, logDose, sheet } from '../specs/helpers.mjs';
import { watchErrors, checkInvariants, setVal } from './guards.mjs';

const NASTY = ['0', '-1', '-0.0001', '1e309', '99999999999999999999', 'abc', '', ' 2 ', '1,5', '0x10', '.', '1e-12', 'NaN', 'Infinity', '٣'];
const XSS = '<img src=x onerror="window.__xss=1">';

// A test for an open bug is expected to fail until the fix lands. When it starts passing,
// Playwright flags it ("expected to fail"): remove the knownBug line and close the issue.
const knownBug = (n) => { test.info().annotations.push({ type: 'issue', description: `https://github.com/RecklessCorpus/peptide-ledger/issues/${n}` }); test.fail(true, `known bug #${n}`); };

let errors;
test.beforeEach(({ page }) => { errors = watchErrors(page); page.setDefaultTimeout(5000); });
test.afterEach(async ({ page }) => {
  const problems = [...errors, ...(await checkInvariants(page))];
  expect(problems, problems.join('\n')).toEqual([]);
});

const closePops = async (page) => {
  await page.waitForTimeout(250); // let a pop-up finish opening
  for (let i = 0; i < 3; i++) {
    const no = page.getByRole('alertdialog').getByRole('button', { name: 'Go back' }).first();
    if (await no.isVisible().catch(() => false)) await no.click(); else break;
  }
};
// Browser/Android Back without ever leaving the app.
const back = async (page) => {
  await page.goBack({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(300);
  const left = !page.url().startsWith('http://127.0.0.1');
  if (left) await page.goForward({ timeout: 5000 }).catch(() => {});
  return left;
};
// Close an open sheet by tapping the dimmed backdrop.
const shut = async (page) => {
  if (await page.locator('#back').isVisible().catch(() => false)) await page.locator('#back').click({ force: true, position: { x: 10, y: 10 }, timeout: 2000 }).catch(() => {});
};
// Go to a tab the way a user would: dismiss whatever is open first.
const tab = async (page, t) => {
  await closePops(page);
  await page.keyboard.press('Escape');
  await shut(page);
  await page.click(`[data-tab="${t}"]`, { timeout: 5000 }).catch(async (e) => {
    const hit = await page.evaluate((sel) => { const b = document.querySelector(sel).getBoundingClientRect(); const n = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return `tab at ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}; viewport ${innerWidth}x${innerHeight}; scrollX ${scrollX}; covered by ${n ? n.tagName + (n.id ? '#' + n.id : '') + '.' + n.className : 'nothing'}`; }, `[data-tab="${t}"]`);
    throw new Error(`can't tap the ${t} tab: ${hit}\n${e.message.split('\n')[0]}`);
  });
};

test('log form survives junk amounts', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  for (const val of NASTY) {
    await page.selectOption('#lVial', 'r1');
    await setVal(page.locator('#lAmt'), val);
    await page.click('#lGo');
    await closePops(page);
  }
  for (const d of (await saved(page)).doses) expect(d.mcg, 'saved dose must be positive').toBeGreaterThan(0);
});

test('calculator survives junk inputs', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.click('#calcBtn');
  const fields = page.locator('#sheetBody input:visible');
  for (let i = 0; i < await fields.count(); i++) for (const val of NASTY) await setVal(fields.nth(i), val);
});

test('check-in survives junk weight and waist', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.click('[data-tab="progress"]');
  for (const val of NASTY) {
    await page.locator('[data-ci="new"]').first().click();
    await setVal(page.locator('#kW'), val);
    await setVal(page.locator('#kWaist'), val);
    await page.click('#kSave');
    await closePops(page);
    await shut(page);
  }
});

test('overdrawing a nearly empty vial keeps amounts sane', async ({ page }) => {
  const v = vial('r1', 'Retatrutide', 2, 1);
  await openApp(page, { vials: [v], doses: [dose('d0', v, 1900)] });
  await logDose(page, 'r1', 5);
  const yes = page.locator('.cpop [data-cp="yes"]');
  if (await yes.isVisible().catch(() => false)) { await page.waitForTimeout(800); await yes.click(); }
  for (const b of ['#odYes', '#odSplit', '#spWhole']) if (await page.locator(b).isVisible().catch(() => false)) { await page.click(b); break; }
  await tab(page, 'vials');
});

test('hammering Log ten times fast does not log ten doses', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.selectOption('#lVial', 'r1');
  await page.fill('#lAmt', '1');
  await Promise.all(Array.from({ length: 10 }, () => page.locator('#lGo').click({ force: true, noWaitAfter: true }).catch(() => {})));
  await page.waitForTimeout(300);
  expect((await saved(page)).doses.length).toBeLessThanOrEqual(1);
});

test('double-tapping a pop-up confirm does not double-save', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await logDose(page, 'r1', 1);
  await logDose(page, 'r1', 1);
  const yes = page.locator('.cpop [data-cp="yes"]');
  await yes.click({ force: true }).catch(() => {});
  await page.waitForTimeout(800);
  await yes.dblclick().catch(() => {});
  await page.waitForTimeout(300);
  expect((await saved(page)).doses.length).toBeLessThanOrEqual(2);
});

test('script in a vial name never runs', async ({ page }) => {
  const v = vial('x1', XSS, 10, 2, { lot: XSS, notes: XSS, source: XSS });
  await openApp(page, { vials: [v], doses: [dose('d1', v, 500, { note: XSS, site: XSS })] });
  for (const t of ['log', 'vials', 'plan', 'progress', 'history', 'more']) await tab(page, t);
  await page.locator('[data-dose="d1"]:visible').first().click({ timeout: 5000 }).catch(() => {});
});

test('Android Back on an open sheet closes it instead of leaving the app', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.click('[data-tab="vials"]');
  await page.click('#fab');
  await expect(page.locator('#back')).toBeVisible();
  const left = await back(page);
  expect(left, 'Back left the app (about:blank) instead of closing the sheet').toBe(false);
});

test('no tab scrolls sideways on a small 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const v = vial('r1', 'Retatrutide with an extremely long peptide name that keeps going', 20, 2);
  await openApp(page, { vials: [v], doses: [dose('d1', v, 500)] });
  for (const t of ['log', 'vials', 'plan', 'progress', 'history', 'more']) {
    await tab(page, t);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(over, `${t} tab is ${over}px too wide`).toBeLessThanOrEqual(1);
  }
});

test('corrupted saved data does not leave a blank screen', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.evaluate(() => localStorage.setItem('vial-ledger-v1', '{"vials":[{"id":1,"mg":"lots"}],"doses":null'));
  await page.reload();
  await expect(page.locator('#ver')).toHaveText(/^v\d/, { timeout: 5000 });
  errors.length = 0; // a logged parse error is fine; a blank app is not
  await page.evaluate(() => localStorage.setItem('vial-ledger-v1', JSON.stringify({ vials: [], doses: [], schedules: [], checkins: [], water: [], settings: { syringe: 100 }, tomb: { vials: {} } })));
});

test('Back after closing a sheet, or swapping sheets, stays sane (issue #29)', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.click('[data-tab="vials"]');
  await page.click('#fab');
  await shut(page); // closed by the app, not by Back
  await page.waitForTimeout(200);
  await page.click('#fab');
  expect(await back(page), 'Back left the app').toBe(false);
  await expect(page.locator('#back')).toBeHidden();
  await page.click('#calcBtn');
  expect(await back(page), 'Back left the app from the calculator').toBe(false);
  await expect(page.locator('#back')).toBeHidden();
  await tab(page, 'history');
  await expect(page.locator('#ver')).toBeVisible();
});
