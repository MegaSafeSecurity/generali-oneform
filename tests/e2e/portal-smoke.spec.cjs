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

test('opens a PI + PL + GPA customer pack and returns to the three-form overview', async ({ page }) => {
  await page.route('**/functions/v1/customer-portal', async (route) => {
    const payload = route.request().postDataJSON();
    if (payload.action === 'load_pack') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          packId: '00000000-0000-4000-8000-000000000001',
          customerEmail: 'customer@example.test',
          status: 'open',
          expiresAt: '2026-12-18T00:00:00.000Z',
          forms: [
            { applicationId: '00000000-0000-4000-8000-000000000011', referenceNo: 'GO-PI00000001', formType: 'PI', status: 'draft', updatedAt: '2026-12-11T00:00:00.000Z', progressCount: 0, token: 'a'.repeat(64), editable: true },
            { applicationId: '00000000-0000-4000-8000-000000000012', referenceNo: 'GO-PL00000001', formType: 'PL', status: 'draft', updatedAt: '2026-12-11T00:00:00.000Z', progressCount: 2, token: 'b'.repeat(64), editable: true },
            { applicationId: '00000000-0000-4000-8000-000000000013', referenceNo: 'GO-GPA000001', formType: 'GPA', status: 'submitted', updatedAt: '2026-12-11T00:00:00.000Z', progressCount: 8, token: 'c'.repeat(64), editable: true }
          ]
        })
      });
      return;
    }
    if (payload.action === 'load') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true, formType: 'PI', formData: {}, sharedProfile: {},
          customerEmail: 'customer@example.test', referenceNo: 'GO-PI00000001',
          status: 'draft', editable: true, expiresAt: '2026-12-18T00:00:00.000Z',
          updatedAt: '2026-12-11T00:00:00.000Z', documents: []
        })
      });
      return;
    }
    await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, code: 'UNEXPECTED_TEST_ACTION' }) });
  });

  await page.goto('/?l=abcdefghijklmnop');
  await expect(page.locator('#packCards')).toBeVisible();
  await expect(page.locator('.pack-form-card')).toHaveCount(3);
  await expect(page.locator('#custTitle')).toContainText(/Permohonan Insurans Generali|Generali Insurance Applications/);
  await page.getByRole('button', { name: /Mula borang|Start form/ }).first().click();
  await expect(page.locator('#custContinue')).toBeVisible();
  await expect(page.locator('#custTitle')).toContainText(/Professional Indemnity|PI/i);
  await page.locator('#custContinue').click();
  await expect(page.locator('#formView')).toBeVisible();
  await page.locator('#backHome').click();
  await expect(page.locator('.pack-form-card')).toHaveCount(3);
});
