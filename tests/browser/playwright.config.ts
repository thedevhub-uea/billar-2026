import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['worker.spec.ts', 'game.spec.ts', 'table.spec.ts', 'flat.spec.ts'],
  workers: 1,
  timeout: 10_000,
  use: { baseURL: 'http://127.0.0.1:4174', headless: true },
  webServer: {
    command:
      'corepack pnpm exec vite --config tests/browser/vite.config.ts --host 127.0.0.1 --port 4174',
    url: 'http://127.0.0.1:4174/tests/browser/worker-harness.html',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
