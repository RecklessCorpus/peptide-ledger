import { test, expect } from '@playwright/test';
import { openApp, saved, sealed } from './helpers.mjs';

test('Load example data only once; then only Remove shows (issue #36)', async ({ page }) => {
  await openApp(page, { hash: 'more' });
  await expect(page.locator('#dClearDemo')).toBeHidden();
  await page.click('#dDemo');
  await expect(page.locator('#dDemo')).toBeHidden();
  await expect(page.locator('#dClearDemo')).toBeVisible();
  expect((await saved(page)).vials.filter((v) => v.example).length).toBe(4);
  await page.click('#dClearDemo');
  await expect(page.locator('#dDemo')).toBeVisible();
  await expect(page.locator('#dClearDemo')).toBeHidden();
});

test('Spending card: diluent box, details toggle, top 3 sources (issue #33)', async ({ page }) => {
  const vials = ['A', 'B', 'C', 'D', 'E'].map((s, i) => sealed('s' + i, 'Pep ' + s, 5, { cost: 50 + i, source: 'Shop ' + s }));
  await openApp(page, { vials, water: [{ id: 'w1', ml: 30, cost: 12, source: 'X', lot: '', opened: '', days: 28, adj: 0, notes: '', created: Date.now() }], hash: 'more' });
  const card = page.locator('#spendCard');
  await expect(card.locator('#spendStat')).toContainText('Diluents');
  await expect(card.locator('#spendHowTx')).toBeHidden();
  await expect(card.locator('#spendSrc .item')).toHaveCount(3);
  await card.locator('#spendMore').click();
  await expect(card.locator('#spendSrc .item')).toHaveCount(5);
  await card.locator('#spendHow summary').click();
  await expect(card.locator('#spendHowTx')).toContainText('Diluents (1 bottle) are not in the vial totals.');
});
