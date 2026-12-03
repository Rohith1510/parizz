import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.PARIZZ_TEST_URL || 'http://localhost:3000',
    browserName: 'chromium',
    headless: true,
    launchOptions: {
      executablePath:
        process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    },
    trace: 'retain-on-failure',
  },
  webServer: undefined,
});
