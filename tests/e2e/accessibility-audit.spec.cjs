const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test.describe('Generali OneForm accessibility baseline', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let sdk;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get: () => sdk,
        set: (value) => {
          sdk = value;
          if (typeof value?.createClient !== 'function' || value.__testAuthStubbed) return;
          const createClient = value.createClient.bind(value);
          value.createClient = (...args) => {
            const client = createClient(...args);
            client.auth.getSession = async () => ({ data: { session: null }, error: null });
            return client;
          };
          Object.defineProperty(value, '__testAuthStubbed', { value: true });
        }
      });
    });
  });

  test('login screen has no WCAG 2.2 A/AA violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#authView')).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const violations = results.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      description: item.description,
      nodes: item.nodes.map((node) => ({
        target: node.target,
        summary: node.failureSummary
      }))
    }));
    console.log('A11Y_LOGIN', JSON.stringify(violations));
    expect(violations).toEqual([]);
  });

  test('primary login controls meet the 44px touch target baseline', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const controls = await page.locator('#langBtn, .auth-tabs button, #googleBtn, #authSubmit, #forgotBtn')
      .evaluateAll((elements) => elements
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => ({
          id: element.id || element.textContent.trim(),
          height: Math.round(element.getBoundingClientRect().height)
        })));
    expect(controls.length).toBeGreaterThan(0);
    expect(controls.filter((control) => control.height < 44)).toEqual([]);
  });
});
