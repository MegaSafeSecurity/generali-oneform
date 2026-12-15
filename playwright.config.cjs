const { defineConfig, devices } = require('@playwright/test');

// GitHub-hosted Ubuntu runners provide python3; Windows development machines
// commonly expose the Python launcher as "py -3" instead.
const staticServerCommand = process.platform === 'win32'
  ? 'py -3 -m http.server 4173 --bind 127.0.0.1'
  : 'python3 -m http.server 4173 --bind 127.0.0.1';

module.exports = defineConfig({
  testDir: './tests/e2e',
  // The portal boot and customer-pack refresh specs share mocked network timing;
  // a single worker avoids cross-browser CPU contention and flaky state assertions.
  workers: 1,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } }
  ],
  webServer: {
    command: staticServerCommand,
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
