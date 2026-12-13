import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openApp, vial, dose, sealed, saved, vialById, logDose, sheet } from './helpers.mjs';

test('app loads and shows its version', async ({ page }) => {
  await openApp(page, { vials: [vial('r1', 'Retatrutide', 5, 1)] });
  const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
  const v = html.match(/var APP_VERSION='([^']+)'/)[1];
  await expect(page.locator('#ver')).toContainText('v' + v);
});

test('blend split reads in the dose-by ingredient (issue: 13 + 6.5 mg blend looked wrong)', async ({ page }) => {
  const parts = [{ name: 'Tesamorelin', mg: 10 }, { name: 'Ipamorelin', mg: 3 }];
  const a = vial('b1', 'Tesa/Ipa', 13, 2, { parts, doseBy: 0, mixed: '2026-12-01' });
  const b = vial('b2', 'Tesa/Ipa', 13, 2, { parts, doseBy: 0, mixed: '2026-12-10' });
  await openApp(page, { vials: [a, b] });
  await logDose(page, 'b1', 15); // 15 mg Tesamorelin, only 10 mg left in b1
  await expect(sheet(page)).toContainText('More than is left?');
  await expect(sheet(page)).toContainText('15 mg Tesamorelin');
  await sheet(page).locator('#odSplit').click();
  const s = sheet(page);
  await expect(s.locator('h2')).toHaveText('Only 10 mg Tesamorelin left in this vial');
  await expect(s).toContainText('5 mg Tesamorelin');
  await expect(s).toContainText('13 mg of the blend: 10 mg Tesamorelin + 3 mg Ipamorelin');
  await expect(s).toContainText('6.5 mg of the blend: 5 mg Tesamorelin + 1.5 mg Ipamorelin');
  await s.locator('#spGo').click();
  const st = await saved(page);
  const parts2 = st.doses.filter((d) => d.grp);
  expect(parts2.map((d) => d.mcg).sort((x, y) => x - y)).toEqual([6500, 13000]);
  expect(new Set(parts2.map((d) => d.grp)).size).toBe(1);
  expect(vialById(st, 'b1').archived).toBe(true);
});

test('IU split: new vial too small for the whole dose offers Log split only', async ({ page }) => {
  const a = vial('h1', 'HGH', 10, 1, { unit: 'iu', mixed: '2026-12-01' });
  const b = vial('h2', 'HGH', 10, 2, { unit: 'iu', mixed: '2026-12-10' });
  await openApp(page, { vials: [a, b, vial('r1', 'Retatrutide', 5, 1)] });
  await logDose(page, 'h1', 15);
  await sheet(page).locator('#odSplit').click();
  await expect(sheet(page).locator('#spWhole')).toHaveCount(0);
  await expect(sheet(page)).toContainText('not enough for the whole dose');
  // 5 IU at 5 IU/mL is 1 mL = 100 units; 10 IU at 10 IU/mL is also 100 units
  await expect(sheet(page)).toContainText('5 IU/mL');
  await sheet(page).locator('#spGo').click();
  const st = await saved(page);
  expect(st.doses.filter((d) => d.grp).map((d) => d.mcg).sort((x, y) => x - y)).toEqual([5, 10]);
});

test('split that empties both vials finishes both, keeps Log usable, and delete brings them back', async ({ page }) => {
  const a = vial('h1', 'HGH', 10, 1, { unit: 'iu', mixed: '2026-12-01' });
  const b = vial('h2', 'HGH', 10, 2, { unit: 'iu', mixed: '2026-12-10' });
  const r = vial('r1', 'Retatrutide', 5, 1);
  await openApp(page, { vials: [a, b, r], doses: [dose('d0', b, 5)] }); // h2 has 5 IU left
  await logDose(page, 'h1', 15);
  await sheet(page).locator('#odSplit').click();
  await sheet(page).locator('#spGo').click();
  let st = await saved(page);
  expect(vialById(st, 'h1').archived).toBe(true);
  expect(vialById(st, 'h2').archived).toBe(true);
  // Log picker must not go blank (bug fixed in 1.30.9)
  await expect(page.locator('#lVial')).toHaveValue('r1');
  await expect(page.locator('#lVialInfo')).not.toHaveText('');
  // Delete the split from Today -> both parts
  await page.locator('[data-dose]').filter({ hasText: 'Split' }).first().click();
  await page.locator('#sheetBody').getByRole('button', { name: /^Delete/ }).first().click();
  await page.locator('#sheetBody').getByRole('button', { name: /both/i }).first().click();
  st = await saved(page);
  expect(st.doses.filter((d) => d.grp)).toHaveLength(0);
  expect(vialById(st, 'h1').archived).toBeFalsy();
  expect(vialById(st, 'h2').archived).toBeFalsy();
});

test('tiny leftover in mg mode: reads 0.1 mg, one highlighted button, Log all finishes the old vial', async ({ page }) => {
  const a = vial('r1', 'Retatrutide', 5, 1, { mixed: '2026-12-01' });
  // r2 holds 10 mg, so taking 5 mg from it leaves half and it stays active.
  const b = vial('r2', 'Retatrutide', 10, 2, { mixed: '2026-12-10' });
  await openApp(page, { vials: [a, b], doses: [dose('d0', a, 4900)] }); // 0.1 mg left in r1
  await logDose(page, 'r1', 5);
  await expect(sheet(page)).toContainText('only 0.1 mg is left');
  await sheet(page).locator('#odSplit').click();
  await expect(sheet(page).locator('h2')).toHaveText('Only 0.1 mg left in this vial');
  await expect(sheet(page).locator('button.primary')).toHaveCount(1);
  await expect(sheet(page).locator('#spWhole')).toHaveClass(/primary/);
  await expect(sheet(page)).toContainText('5 mg/mL');
  await sheet(page).locator('#spWhole').click();
  const st = await saved(page);
  expect(vialById(st, 'r1').archived).toBe(true);
  expect(vialById(st, 'r2').archived).toBeFalsy();
  expect(st.doses.find((d) => d.vialId === 'r2').mcg).toBe(5000);
});

test('no second vial: More than is left offers Mix one', async ({ page }) => {
  const a = vial('r1', 'Retatrutide', 5, 1);
  await openApp(page, { vials: [a, sealed('s1', 'Retatrutide', 5)], doses: [dose('d0', a, 4900)] });
  await logDose(page, 'r1', 5);
  await expect(sheet(page)).toContainText('No other mixed Retatrutide vial has enough left');
  await expect(sheet(page).locator('#odMix')).toBeVisible();
  await expect(sheet(page).locator('#odSplit')).toHaveCount(0);
});
