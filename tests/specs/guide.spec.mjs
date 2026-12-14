import { test, expect } from '@playwright/test';

test('guide search filters sections and highlights matches', async ({ page }) => {
  await page.goto('/guide.html');
  await expect(page.locator('nav.toc a')).toHaveCount(6);
  const q = page.locator('#gq');
  await q.fill('calendar');
  await expect(page.locator('mark').first()).toBeVisible();
  await expect(page.locator('#gcount')).toContainText('match');
  await expect(page.locator('#setup')).toBeHidden();
  await expect(page.locator('#plan')).toBeVisible();
  await expect(page.locator('nav.toc a[href="#setup"]')).toBeHidden();
  await q.fill('zzqqxx');
  await expect(page.locator('#gcount')).toHaveText(/No matches/);
  await page.locator('#gclr').click();
  await expect(page.locator('mark')).toHaveCount(0);
  await expect(page.locator('#setup')).toBeVisible();
  await page.locator('nav.toc a[href="#faq"]').click();
  await expect(page).toHaveURL(/#faq$/);
});
