import { test, expect } from '@playwright/test';
import { openApp, vial, saved } from './helpers.mjs';

test('COA link: https only, saves, shows chip and Open COA (issue #32)', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Test peptide', 5, 1)], hash: 'vials' });
  await page.locator('#vialList [data-vial="r1"]').click();
  await page.fill('#vCoa', 'http://lab.example/report/1');
  await page.click('#vSave');
  await expect(page.locator('#vErr')).toContainText('https://');
  await page.fill('#vCoa', 'https://lab.example/report/1');
  await expect(page.locator('#coaOpen')).toHaveAttribute('href', 'https://lab.example/report/1');
  await page.click('#vSave');
  expect((await saved(page)).vials[0].coa).toBe('https://lab.example/report/1');
  await expect(page.locator('#vialList')).toContainText('COA');
});

test('Show QR draws a code on wide screens', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, hasTouch: false, isMobile: false });
  const page = await ctx.newPage();
  await openApp(page, { vials: [vial('r1', 'Test peptide', 5, 1, { coa: 'https://lab.example/r' })], hash: 'vials' });
  await page.locator('#vialList [data-vial="r1"]').click();
  await page.click('#coaShow');
  await expect(page.locator('#coaQr svg')).toBeVisible();
  await ctx.close();
});
