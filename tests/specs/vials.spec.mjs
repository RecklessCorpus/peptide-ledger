import { test, expect } from '@playwright/test';
import { openApp, vial, sealed, saved } from './helpers.mjs';

const tb = (n) => Array.from({ length: n }, (_, i) => sealed('tb' + i, 'TB-500', 10));

test('Log screen has no Sealed stock card', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 5, 1), ...tb(3)] });
  await expect(page.getByRole('heading', { name: 'Sealed stock' })).toHaveCount(0);
});

test('Delete all removes every sealed vial of that item after a confirm (issue #14)', async ({ page }) => {
  const other = sealed('bp1', 'BPC-157', 10);
  const active = vial('tbA', 'TB-500', 10, 2);
  await openApp(page, { vials: [...tb(5), other, active], prefs: { vt: 'sealed' }, hash: 'vials' });
  await page.locator('#vialList [data-vial="tb0"]').first().click();
  await page.locator('#vDel').click();
  await expect(page.locator('#vDelBox')).toContainText('Delete 1 vial, or all 5 sealed TB-500');
  await page.locator('#vDelAll').click();
  await expect(page.locator('#vDelBox')).toContainText('cannot undo');
  let st = await saved(page);
  expect(st.vials.filter((v) => v.name === 'TB-500' && !v.bac)).toHaveLength(5); // nothing gone before confirming
  await page.locator('#vDelAllYes').click();
  st = await saved(page);
  expect(st.vials.filter((v) => v.name === 'TB-500' && !v.bac)).toHaveLength(0);
  expect(st.vials.find((v) => v.id === 'bp1')).toBeTruthy();
  expect(st.vials.find((v) => v.id === 'tbA')).toBeTruthy();
});

test('Delete 1 vial removes only one', async ({ page }) => {
  await openApp(page, { vials: tb(5), prefs: { vt: 'sealed' }, hash: 'vials' });
  await page.locator('#vialList [data-vial="tb0"]').first().click();
  await page.locator('#vDel').click();
  await page.locator('#vDelYes').click();
  const st = await saved(page);
  expect(st.vials.filter((v) => v.name === 'TB-500')).toHaveLength(4);
});
