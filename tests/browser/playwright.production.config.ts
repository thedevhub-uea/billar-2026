import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['worker.spec.ts', 'game.spec.ts', 'table.spec.ts', 'flat.spec.ts'],
  workers: 1,
  timeout: 10_000,
  use: { baseURL: 'http://127.0.0.1:4175', headless: true },
  webServer: {
    command:
      'corepack pnpm exec vite build --config tests/browser/vite.config.ts && corepack pnpm exec vite preview --config tests/browser/vite.config.ts --host 127.0.0.1 --port 4175',
    url: 'http://127.0.0.1:4175/tests/browser/worker-harness.html',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
