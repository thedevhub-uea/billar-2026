import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  testMatch: 'labs.spec.ts',
  workers: 1,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:4189', viewport: { width: 960, height: 540 } },
  projects: ['chromium', 'firefox', 'webkit'].map((name) => ({
    name,
    use: { browserName: name as 'chromium' | 'firefox' | 'webkit' },
  })),
  webServer: {
    cwd: process.cwd(),
    command: 'node tests/browser/labs-server.mjs',
    url: 'http://127.0.0.1:4189/labs/labs.html',
  },
});
