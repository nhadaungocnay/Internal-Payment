import { test, expect } from '@playwright/test';

test.describe('Workflow v2 & System Eval Smoke', () => {
  test('Login page renders cleanly', async ({ page }) => {
    await page.goto('/vi/login');
    await expect(page.locator('form')).toBeVisible();
  });

  test('Setup route responds without 500 error', async ({ page }) => {
    const res = await page.goto('/vi/setup');
    expect(res?.status()).toBeLessThan(500);
  });
});
