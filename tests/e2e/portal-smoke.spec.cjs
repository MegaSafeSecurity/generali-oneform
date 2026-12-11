const { test, expect } = require('@playwright/test');

test.describe('Generali OneForm public portal', () => {
  test('renders branded sign-in and accessible controls', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Generali OneForm/i);
    await expect(page.getByRole('link', { name: /Generali OneForm home/i })).toBeVisible();
    await expect(page.locator('#authView')).toBeVisible();
    await expect(page.locator('#authEmail')).toBeVisible();
    await expect(page.locator('#authPass')).toBeVisible();
    await expect(page.locator('#googleBtn')).toBeVisible();
    await expect(page.locator('#authSubmit')).toBeVisible();
  });

  test('switches between login and signup tabs', async ({ page }) => {
    await page.goto('/');
    const login = page.getByRole('tab', { name: 'Log masuk' });
    const signup = page.getByRole('tab', { name: 'Daftar' });
    await expect(login).toHaveAttribute('aria-selected', 'true');
    await signup.click();
    await expect(signup).toHaveAttribute('aria-selected', 'true');
    await expect(login).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#nameField')).toBeVisible();
    await login.click();
    await expect(page.locator('#nameField')).toBeHidden();
  });

  test('language control updates interface without breaking form', async ({ page }) => {
    await page.goto('/');
    await page.locator('#langBtn').click();
    await expect(page.locator('#authEmail')).toBeVisible();
    await expect(page.locator('#authPass')).toBeVisible();
    await expect(page.locator('#authSubmit')).toBeVisible();
  });

  for (const width of [375, 768, 1024, 1440]) {
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
    });
  }
});
