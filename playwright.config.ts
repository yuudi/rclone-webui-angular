import { defineConfig } from '@playwright/test';

const ci = !!process.env['CI'];

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/build.ts',
  fullyParallel: true,
  workers: ci ? 2 : 3,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: [[ci ? 'line' : 'list'], ['html', { open: 'never' }]],
  use: {
    locale: 'en-US',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: ci
    ? [
        { name: 'chromium', use: { browserName: 'chromium' } },
        { name: 'firefox', use: { browserName: 'firefox' } },
        { name: 'webkit', use: { browserName: 'webkit' } },
      ]
    : [{ name: 'chrome', use: { browserName: 'chromium', channel: 'chrome' } }],
});
