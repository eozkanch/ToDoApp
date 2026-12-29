import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4179', locale: 'tr-TR', trace: 'retain-on-failure' },
  webServer: {
    command: 'pnpm build && pnpm preview --port 4179 --strictPort',
    url: 'http://localhost:4179',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
