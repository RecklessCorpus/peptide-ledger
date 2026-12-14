import { test, expect } from '@playwright/test';
import { openApp, sealed, saved, day } from './helpers.mjs';

test('add an AAW bottle, mix a vial from it: type shows and discard days fill in (issue #5)', async ({ page }) => {
  await openApp(page, { vials: [sealed('s1', 'Test peptide', 10)], prefs: { vt: 'water' }, hash: 'vials' });
  await page.click('#fab');
  await page.selectOption('#wType', 'aaw');
  await page.fill('#wMl', '10');
  await page.fill('#wVD', '14');
  await page.fill('#wOpen', day(0));
  await page.click('#wSave');
  await expect(page.locator('#vialList')).toContainText('10 mL AAW');
  let st = await saved(page);
  expect(st.water[0]).toMatchObject({ type: 'aaw', vialDays: 14 });
  await page.locator('.seg [data-vt="sealed"]').click();
  await page.locator('#vialList [data-mix="s1"]').click();
  await expect(page.locator('#mxDays')).toHaveValue('14');
  await page.fill('#mxW', '2');
  await page.click('#mxGo');
  await expect(page.locator('#vialList')).toContainText('in 2 mL AAW');
  st = await saved(page);
  expect(st.vials[0]).toMatchObject({ waterId: st.water[0].id, days: 14 });
});

test('Other diluent needs a name; old bottles read as BAC water', async ({ page }) => {
  const old = { id: 'w1', ml: 30, source: '', lot: '', cost: 0, days: 28, opened: day(-2), adj: 0, created: Date.now() };
  await openApp(page, { water: [old], prefs: { vt: 'water' }, hash: 'vials' });
  await expect(page.locator('#vialList')).toContainText('30 mL BAC water');
  await page.click('#fab');
  await page.selectOption('#wType', 'other');
  await page.fill('#wMl', '5');
  await page.click('#wSave');
  await expect(page.locator('#wErr')).toContainText('diluent name');
  await page.fill('#wTN', 'Saline 0.9%');
  await page.click('#wSave');
  await expect(page.locator('#vialList')).toContainText('Saline 0.9%');
});
