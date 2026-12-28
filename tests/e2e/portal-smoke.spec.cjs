const { test, expect } = require('@playwright/test');

// Playwright creates isolated storage for each test; do not shadow the Supabase UMD global before its script loads.

test.describe('MyTera OneForm public portal', () => {
  test('renders MyTera branded sign-in and accessible controls', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/(?:MyTera OneForm|Generali OneForm)/i);
    await expect(page.getByRole('link', { name: /MyTera/i })).toBeVisible();
    await expect(page.locator('#authView')).toBeVisible();
    await expect(page.locator('#authEmail')).toBeVisible();
    await expect(page.locator('#authPass')).toBeVisible();
    await expect(page.locator('#googleBtn')).toBeVisible();
    await expect(page.locator('#authSubmit')).toBeVisible();
  });

  test('switches between login and signup tabs', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#authView')).toBeVisible();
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


test.describe('Agent dashboard responsive actions', () => {
  for (const width of [320, 375, 768, 1024]) {
    test(`dashboard action buttons remain readable at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.evaluate(() => {
        document.body.dataset.mode = 'app';
        const card = document.createElement('section');
        card.className = 'selection-card';
        card.innerHTML = `
          <div class="app-list">
            <article class="app-row">
              <div class="app-row-head"><span class="app-ref">GO-20261211-ABCDEF</span><span class="pill st-submitted">Submitted</span></div>
              <div class="app-row-meta"><small>PI + PL + GPA</small><small class="app-date">11 Dec 2026</small></div>
              <div class="row-actions">
                <button class="row-btn">PDF</button><button class="row-btn">Edit / Pembetulan</button>
                <button class="row-btn">Pautan</button><button class="row-btn neutral">Arkib</button>
              </div>
            </article>
          </div>
        `;
        document.querySelector('#main').replaceChildren(card);
      });
      const row = page.locator('.app-row');
      await expect(row).toBeVisible();
      const buttons = page.locator('.row-actions button');
      await expect(buttons).toHaveCount(4);
      for (const button of await buttons.all()) {
        const box = await button.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(70);
      }
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
    });
  }
});

test('customer submission has persistent feedback and a live success target', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#submitFeedback')).toHaveAttribute('role', 'status');
  await expect(page.locator('#submitFeedback')).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('#doneText')).toHaveAttribute('role', 'status');
  await expect(page.locator('#doneText')).toHaveAttribute('aria-live', 'polite');
});

test('customer submit returns immediately and updates when background PDF is ready', async ({ page }) => {
  let submitCalls = 0;
  let statusCalls = 0;
  await page.route('**/functions/v1/customer-portal', async (route) => {
    const payload = route.request().postDataJSON();
    if (payload.action === 'load_pack') {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, code: 'PACK_LINK_INVALID_OR_EXPIRED' })
      });
      return;
    }
    if (payload.action === 'load') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true, formType: 'PI', formData: {}, sharedProfile: {},
          customerEmail: 'customer@example.test', referenceNo: 'GO-PI00000099',
          status: 'draft', editable: true, expiresAt: '2026-12-18T00:00:00.000Z',
          updatedAt: '2026-12-11T00:00:00.000Z',
          documents: [{ document_type: 'applicant_signature' }, { document_type: 'company_stamp' }]
        })
      });
      return;
    }
    if (payload.action === 'submit') {
      submitCalls += 1;
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true, referenceNo: 'GO-PI00000099', status: 'submitted',
          pdfReady: false, emailStatus: 'processing', processing: true
        })
      });
      return;
    }
    if (payload.action === 'status') {
      statusCalls += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true, referenceNo: 'GO-PI00000099', status: 'email_queued',
          pdfReady: true, emailStatus: 'sent'
        })
      });
      return;
    }
    await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, code: 'UNEXPECTED_TEST_ACTION' }) });
  });

  await page.goto('/?l=abcdefghijklmnop');
  await expect(page.locator('#custContinue')).toBeVisible();
  await page.locator('#custContinue').click();
  await expect(page.locator('#formView')).toBeVisible();
  await page.evaluate(() => {
    const declaration = document.querySelector('#confirmAccuracy');
    if (declaration) declaration.checked = true;
    document.querySelector('#submitApplication')?.click();
  });
  await expect(page.locator('#doneView')).toBeVisible();
  await expect(page.locator('#doneText')).toContainText('PDF akhir telah dijana');
  await expect(page.locator('#downloadPdfDone')).toBeVisible();
  expect(submitCalls).toBe(1);
  expect(statusCalls).toBeGreaterThan(0);
});

test('guest-link failures stay on the customer screen and never show staff login', async ({ page }) => {
  await page.route('**/functions/v1/customer-portal', async (route) => {
    const payload = route.request().postDataJSON();
    const code = payload.action === 'load_pack' ? 'PACK_LINK_INVALID_OR_EXPIRED' : 'LINK_INVALID_OR_EXPIRED';
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ ok: false, code })
    });
  });
  await page.goto('/?l=abcdefghijklmnop');
  await expect(page.locator('#custHomeView')).toBeVisible();
  await expect(page.locator('#authView')).toBeHidden();
  await expect(page.locator('#customerAccessError')).toBeVisible();
  await expect(page.locator('#authEmail')).toBeHidden();
});


test('customer refresh keeps staff login hidden while the customer pack reloads', async ({ page }) => {
  test.setTimeout(45000);
  let requests = 0;
  await page.route('**/functions/v1/customer-portal', async (route) => {
    const payload = route.request().postDataJSON();
    if (payload.action !== 'load_pack') {
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, code: 'UNEXPECTED_TEST_ACTION' }) });
      return;
    }
    requests += 1;
    await new Promise((resolve) => setTimeout(resolve, 180));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true, packId: '00000000-0000-4000-8000-000000000001',
        customerEmail: 'customer@example.test', status: 'open',
        expiresAt: '2026-12-18T00:00:00.000Z',
        forms: [
          { applicationId: '00000000-0000-4000-8000-000000000011', referenceNo: 'GO-PI00000001', formType: 'PI', status: 'draft', progressCount: 0, token: 'a'.repeat(64), editable: true },
          { applicationId: '00000000-0000-4000-8000-000000000012', referenceNo: 'GO-PL00000001', formType: 'PL', status: 'draft', progressCount: 0, token: 'b'.repeat(64), editable: true },
          { applicationId: '00000000-0000-4000-8000-000000000013', referenceNo: 'GO-GPA000001', formType: 'GPA', status: 'draft', progressCount: 0, token: 'c'.repeat(64), editable: true }
        ]
      })
    });
  });

  await page.goto('/?l=abcdefghijklmnop', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#bootView')).toBeVisible();
  await expect(page.locator('#authView')).toBeHidden();
  await expect(page.locator('#packCards')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.pack-form-card')).toHaveCount(3, { timeout: 15000 });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#bootView')).toBeVisible();
  await expect(page.locator('#authView')).toBeHidden();
  await expect(page.locator('#packCards')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.pack-form-card')).toHaveCount(3, { timeout: 15000 });
  expect(requests).toBe(2);
});

test('loads the pinned Supabase client from the same origin', async ({ page }) => {
  const externalSdkRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('cdn.jsdelivr.net/npm/@supabase/supabase-js')) {
      externalSdkRequests.push(request.url());
    }
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#authView')).toBeVisible({ timeout: 15000 });
  await expect.poll(() => page.evaluate(() => typeof window.supabase?.createClient), { timeout: 15000 }).toBe('function');
  expect(externalSdkRequests).toEqual([]);
});


test('Biz PA insured person editor preserves rows when adding and removing people', async ({ page }) => {
  await page.route('**/functions/v1/customer-portal', async (route) => {
    const payload = route.request().postDataJSON();
    if (payload.action === 'load_pack') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true, packId: '00000000-0000-4000-8000-000000000001',
          customerEmail: 'customer@example.test', status: 'open',
          expiresAt: '2026-12-18T00:00:00.000Z',
          forms: [
            { applicationId: '00000000-0000-4000-8000-000000000011', referenceNo: 'GO-PI00000001', formType: 'PI', status: 'draft', progressCount: 0, token: 'a'.repeat(64), editable: true },
            { applicationId: '00000000-0000-4000-8000-000000000012', referenceNo: 'GO-PL00000001', formType: 'PL', status: 'draft', progressCount: 0, token: 'b'.repeat(64), editable: true },
            { applicationId: '00000000-0000-4000-8000-000000000013', referenceNo: 'GO-GPA000001', formType: 'GPA', status: 'draft', progressCount: 0, token: 'c'.repeat(64), editable: true }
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
          ok: true, formType: 'GPA',
          formData: {
            insuredPersons: [
              { name: 'ALI BIN ABU', nricPassport: '800101-12-1234', occupationClass: 'CLASS 1 & 2' },
              { name: 'SITI BINTI ALI', nricPassport: '850505-12-5678', occupationClass: 'CLASS 3' }
            ]
          },
          sharedProfile: {}, customerEmail: 'customer@example.test',
          referenceNo: 'GO-GPA000001', status: 'draft', editable: true,
          expiresAt: '2026-12-18T00:00:00.000Z', updatedAt: '2026-12-11T00:00:00.000Z', documents: []
        })
      });
      return;
    }
    await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, code: 'UNEXPECTED_TEST_ACTION' }) });
  });

  await page.goto('/?l=abcdefghijklmnop');
  await expect(page.locator('#packCards')).toBeVisible();
  await page.getByRole('button', { name: /Mula borang|Start form/ }).nth(2).click();
  await expect(page.locator('#custContinue')).toBeVisible();
  await page.locator('#custContinue').click();

  const people = page.locator('.insured-person-card');
  await expect(people).toHaveCount(2);
  await expect(people.nth(0).locator('input').first()).toHaveValue('ALI BIN ABU');
  await expect(people.nth(1).locator('input').first()).toHaveValue('SITI BINTI ALI');

  await page.locator('.insured-person-add').click();
  await expect(people).toHaveCount(3);
  await page.locator('.insured-person-remove').last().click();
  await expect(people).toHaveCount(2);
  await page.locator('.insured-person-remove').first().click();
  await expect(people).toHaveCount(1);
  await expect(page.locator('.insured-person-remove')).toBeDisabled();
});


test('keeps the background-removal model and WASM out of the initial page load', async ({ page }) => {
  const heavyAssets = [];
  page.on('request', (request) => {
    if (/\.onnx(?:\?|$)|ort-wasm[^/]*\.wasm(?:\?|$)/i.test(request.url())) {
      heavyAssets.push(request.url());
    }
  });

  await page.goto('/');
  await expect(page.locator('#authView')).toBeVisible();
  expect(heavyAssets).toEqual([]);
});


test('uses the lossless WebP brand logo while retaining the PNG fallback', async ({ page }) => {
  const fallbackRequests = [];
  page.on('request', (request) => {
    if (/generali-logo(?:@2x)?\.png(?:\?|$)/.test(request.url())) fallbackRequests.push(request.url());
  });
  await page.goto('/');
  const logo = page.locator('.brand-logo');
  await expect(logo).toBeVisible();
  const image = await logo.evaluate((element) => ({
    currentSrc: element.currentSrc,
    naturalWidth: element.naturalWidth,
    complete: element.complete
  }));
  expect(image.currentSrc).toMatch(/mytera-logo\.webp(?:\?.*)?$/);
  expect(image.complete).toBe(true);
  expect(image.naturalWidth).toBeGreaterThan(0);
  expect(fallbackRequests).toEqual([]);
});


test('uses the CSS-only liquid navigation fallback on low-power devices', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, get: () => 2 });
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => 2 });
    window.__webglRequested = false;
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2') window.__webglRequested = true;
      return originalGetContext.apply(this, [type, ...args]);
    };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(() => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const nav = window.LiquidNav.mount(host, {
      items: [
        { label: 'Home', icon: window.LiquidNav.ICONS.home },
        { label: 'Forms', icon: window.LiquidNav.ICONS.plane }
      ]
    });
    nav.setActive(1);
    return {
      gl: nav.el.dataset.gl,
      refract: nav.el.dataset.refract,
      current: nav.current,
      fallbackDisplay: getComputedStyle(nav.el.querySelector('.nimbus-drop')).display,
      buttonCount: nav.el.querySelectorAll('button').length
    };
  });
  expect(result.gl).toBe('off');
  expect(result.refract).toBe('off');
  expect(result.current).toBe(1);
  expect(result.fallbackDisplay).toBe('block');
  expect(result.buttonCount).toBe(2);
  expect(await page.evaluate(() => window.__webglRequested)).toBe(false);
});
