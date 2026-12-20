import { test, expect } from '@playwright/test';

test('Logo dan favicon tersedia dari subfolder pada desktop dan mobile', async ({ page, request }) => {
  await page.goto('/thesiscamp/?demo=1');
  const logo = page.locator('.brand-mark');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect((await request.get(new URL(icon, page.url()).href)).ok()).toBe(true);
  await page.getByRole('button', { name: 'Masuk sebagai pembimbing' }).click();
  await expect(page.locator('.sidebar .brand-mark')).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator('.mobile-brand img')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
