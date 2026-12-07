import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build (vite preview), so the Content Security Policy is in force.
// Gemini is always mocked in these tests; see tests/e2e/helpers.js.
// PF_BASE_URL runs the same tests against a deployed copy, for example the live GitHub Pages site.
const LOCAL = 'http://localhost:4173/planfolio/';
const BASE = process.env.PF_BASE_URL || LOCAL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE,
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.PF_BASE_URL ? undefined : {
    command: 'npm run preview',
    url: LOCAL,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
