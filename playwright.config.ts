import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3108',
    channel: 'msedge',
    headless: true,
  },
  webServer: {
    command: 'npx next start -p 3108 -H 127.0.0.1',
    url: 'http://127.0.0.1:3108',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});

