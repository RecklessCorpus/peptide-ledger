import { test, expect } from '@playwright/test';
import { openApp, vial, dose, saved, vialById, logDose, sheet, iso } from './helpers.mjs';

test('editing a dose above what is left warns, then saves on second tap (issue #17)', async ({ page }) => {
  const v = vial('r1', 'Retatrutide', 20, 2);
  await openApp(page, { vials: [v], doses: [dose('d0', v, 9000, { ts: iso(600) }), dose('d1', v, 9000)] });
  await page.click('[data-tab="history"]');
  await page.locator('[data-dose="d1"]:visible').first().click();
  await sheet(page).locator('#eAmt').fill('12000');
  await sheet(page).locator('#eSave').click();
  await expect(page.locator('.cpop')).toContainText('More than is left?');
  await expect(page.locator('[data-cp="yes"]')).toBeDisabled();
  await page.locator('[data-cp="no"]').click();
  expect((await saved(page)).doses.find((d) => d.id === 'd1').mcg).toBe(9000);
  await sheet(page).locator('#eSave').click();
  await page.locator('[data-cp="yes"]').click();
  expect((await saved(page)).doses.find((d) => d.id === 'd1').mcg).toBe(12000);
});

test('logging the same dose twice in 10 minutes asks first (issue #18)', async ({ page }) => {
  const v = vial('r1', 'Retatrutide', 20, 2);
  await openApp(page, { vials: [v] });
  await logDose(page, 'r1', 2);
  await logDose(page, 'r1', 2);
  await expect(page.locator('.cpop')).toContainText('Log it again?');
  await page.locator('[data-cp="no"]').click();
  expect((await saved(page)).doses.length).toBe(1);
  await page.click('#lGo');
  await page.locator('[data-cp="yes"]').click();
  expect((await saved(page)).doses.length).toBe(2);
});

test('check-in blocks zero/negative and asks on a big weight jump (issue #19)', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 20, 2)] });
  await page.click('[data-tab="progress"]');
  await page.locator('[data-ci="new"]').first().click();
  await page.fill('#kW', '-5');
  await page.click('#kSave');
  await expect(page.locator('#kErr')).toContainText('more than 0');
  await page.fill('#kW', '240');
  await page.click('#kSave');
  await page.locator('[data-ci="new"]').first().click();
  await page.fill('#kW', '138');
  await page.click('#kSave');
  await expect(page.locator('.cpop')).toContainText('less than your last check-in');
  await page.locator('[data-cp="yes"]').click();
  expect((await saved(page)).checkins.length).toBe(2);
  await page.locator('[data-ci="new"]').first().click();
  await page.fill('#kWaist', '25');
  await page.click('#kSave');
  await page.locator('[data-ci="new"]').first().click();
  await page.fill('#kWaist', '5');
  await page.click('#kSave');
  await expect(page.locator('.cpop')).toContainText('Big change in waist?');
});

test('blend split updates while editing the amount (issue #20)', async ({ page }) => {
  const parts = [{ name: 'X', mg: 10 }, { name: 'Y', mg: 3 }];
  const v = vial('b1', 'Blend', 13, 2, { parts });
  await openApp(page, { vials: [v], doses: [dose('d1', v, 1300, { parts: [{ name: 'X', mcg: 1000 }, { name: 'Y', mcg: 300 }] })] });
  await page.click('[data-tab="history"]');
  await page.locator('[data-dose="d1"]:visible').first().click();
  await sheet(page).locator('#eAmt').fill('2600');
  await expect(sheet(page).locator('#eParts')).toContainText('2 mg');
});
