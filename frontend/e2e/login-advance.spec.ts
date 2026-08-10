import { test, expect } from '@playwright/test';

test.describe('Login and Advance List E2E', () => {
  test('should login successfully and navigate to Advance List without 500 errors', async ({ page }) => {
    // 1. Navigate to the login page
    await page.goto('/login');

    // 2. Fill in credentials and submit
    await page.fill('input#login_username', 'admin');
    await page.fill('input#login_password', 'admin');
    await page.click('button[type="submit"]');

    // 3. Verify successful login by checking that we leave the login page
    await expect(page).not.toHaveURL(/.*\/login/);

    // 4. Navigate to Advance Payment List (ignoring locale prefix)
    // We can just click the menu item or go directly. Let's go directly.
    await page.goto('/en/advance-payment/advance');

    // 5. Verify the data table loads successfully (no internal server error toast)
    // Wait for the table row or empty state to appear
    await expect(page.locator('.ant-table-wrapper')).toBeVisible({ timeout: 10000 });

    // Assert that the error toast is NOT visible
    const errorToast = page.locator('.ant-message-error');
    await expect(errorToast).not.toBeVisible();
  });
});
