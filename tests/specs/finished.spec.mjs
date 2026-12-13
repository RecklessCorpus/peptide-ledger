import { test, expect } from '@playwright/test';
import { openApp, vial, saved } from './helpers.mjs';

// Finished vials grouped by peptide (issue #13).
const done = (id, name, mg, finishedDaysAgo, extra = {}) =>
  vial(id, name, mg, 2, { archived: true, finishedAt: Date.now() - finishedDaysAgo * 864e5, lot: 'L' + id, ...extra });

const finished = [
  done('b1', 'BPC-157', 10, 9),
  done('t1', 'TB-500', 10, 8),
  done('b2', 'BPC-157', 5, 4),
  done('b3', 'BPC-157', 10, 1),
];

test('Finished tab shows one row per peptide with a count, closed until tapped', async ({ page }) => {
  await openApp(page, { vials: finished, prefs: { vt: 'done' }, hash: 'vials' });
  const heads = page.locator('#vialList [data-fg]');
  await expect(heads).toHaveCount(2);
  await expect(heads.nth(0)).toContainText('BPC-157 · 3 finished'); // first peptide in the list comes first
  await expect(heads.nth(0)).toContainText('10 mg, 5 mg');
  await expect(heads.nth(1)).toContainText('TB-500 · 1 finished');
  await expect(page.locator('#vialList button.vial')).toHaveCount(0);

  await heads.nth(0).click();
  await expect(page.locator('#vialList button.vial')).toHaveCount(3);
  await expect(page.locator('#vialList [data-vial="b2"]')).toContainText('Finished');
  await expect(page.locator('#vialList [data-vial="b2"]')).toContainText('Lot Lb2');

  await page.locator('#vialList [data-fg]').nth(0).click();
  await expect(page.locator('#vialList button.vial')).toHaveCount(0);
});

test('Select mode opens every group and a group row ticks all its vials', async ({ page }) => {
  await openApp(page, { vials: finished, prefs: { vt: 'done' }, hash: 'vials' });
  await page.locator('#fSel').click();
  await expect(page.locator('#vialList button.vial')).toHaveCount(4);
  await page.locator('#vialList [data-fg]').nth(0).click();
  await expect(page.locator('#fDel')).toContainText('Delete (3)');
  await page.locator('#fDel').click();
  await page.locator('#fdYes').click();
  await expect(page.locator('#vialList [data-fg]')).toHaveCount(1);
  await page.locator('#snackUndo').click();
  await expect(page.locator('#vialList [data-fg]')).toHaveCount(2);
  const st = await saved(page);
  expect(st.vials.filter((v) => v.name === 'BPC-157')).toHaveLength(3);
});
