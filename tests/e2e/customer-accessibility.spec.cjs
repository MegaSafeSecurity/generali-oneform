const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test('PI, PL and GPA customer forms meet WCAG 2.2 A/AA', async ({ page }) => {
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
            { applicationId: '00000000-0000-4000-8000-000000000012', referenceNo: 'GO-PL00000001', formType: 'PL', status: 'draft', updatedAt: '2026-12-11T00:00:00.000Z', progressCount: 0, token: 'b'.repeat(64), editable: true },
            { applicationId: '00000000-0000-4000-8000-000000000013', referenceNo: 'GO-GPA000001', formType: 'GPA', status: 'draft', updatedAt: '2026-12-11T00:00:00.000Z', progressCount: 0, token: 'c'.repeat(64), editable: true }
          ]
        })
      });
      return;
    }
    if (payload.action === 'load') {
      const formType = payload.token?.startsWith('b') ? 'PL' : payload.token?.startsWith('c') ? 'GPA' : 'PI';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true, formType, formData: {}, sharedProfile: {},
          customerEmail: 'customer@example.test',
          referenceNo: formType === 'PI' ? 'GO-PI00000001' : formType === 'PL' ? 'GO-PL00000001' : 'GO-GPA000001',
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

  const packResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  console.log('A11Y_PACK', JSON.stringify(packResults.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) }))));
  expect(packResults.violations).toEqual([]);

  for (const [index, formType] of ['PI', 'PL', 'GPA'].entries()) {
    await page.getByRole('button', { name: /Mula borang|Start form/ }).nth(index).click();
    await expect(page.locator('#custContinue')).toBeVisible();
    await page.locator('#custContinue').click();
    await expect(page.locator('#formView')).toBeVisible();
    const entryControls = await page.locator('.form-panel .field input:not([type="checkbox"]):not([type="radio"]), .form-panel .field select, .form-panel .field textarea')
      .evaluateAll((elements) => elements
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => ({
          tag: element.tagName,
          height: Math.round(element.getBoundingClientRect().height),
          fontSize: Number.parseFloat(getComputedStyle(element).fontSize)
        })));
    expect(entryControls.length).toBeGreaterThan(0);
    expect(entryControls.filter((control) => control.height < 44 || control.fontSize < 16)).toEqual([]);
    await expect(page.locator('#custTitle')).toContainText({ PI: 'Professional Indemnity', PL: 'Public Liability Insurance', GPA: 'Biz PA Proposal Form' }[formType]);
    if (formType === 'GPA') {
      await expect(page.locator('.bizpa-plan-section')).toBeVisible();
      await expect(page.locator('input[name="bizPaPlan"]:checked')).toHaveValue('1');
      await expect(page.locator('input[name="bizPaAdditionalBenefit"]:checked')).toHaveValue('B');
      await expect(page.locator('.bizpa-benefit-table tbody tr')).toHaveCount(18);
      await expect(page.locator('.bizpa-benefit-details summary')).toContainText('PLAN 1');
      await expect(page.locator('.bizpa-plan-card')).toHaveCount(3);
      await expect(page.locator('.bizpa-plan-card').nth(1)).toContainText('RM 50,000');
      await expect(page.locator('.bizpa-plan-card').nth(2)).toContainText('RM 100,000');
    } else {
      await expect(page.locator('.bizpa-plan-section')).toHaveCount(0);
    }
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const violations = results.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) }));
    console.log('A11Y_' + formType, JSON.stringify(violations));
    expect(violations).toEqual([]);
    if (formType !== 'GPA') {
      await page.locator('#backHome').click();
      await expect(page.locator('#packCards')).toBeVisible();
    }
  }
});
