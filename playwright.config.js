import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build (vite preview), so the Content Security Policy is in force.
// Gemini is always mocked in these tests; see tests/e2e/helpers.js.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/planfolio/',
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/planfolio/',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
