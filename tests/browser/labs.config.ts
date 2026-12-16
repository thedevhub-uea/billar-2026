import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  testMatch: process.env.IGNITE_PROFILE ? 'labs-profile.spec.ts' : 'labs.spec.ts',
  workers: 1,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:4189', viewport: { width: 960, height: 540 } },
  projects: process.env.IGNITE_D3D
    ? [
        {
          name: 'd3d',
          use: {
            browserName: 'chromium',
            channel: 'chromium',
            launchOptions: { args: ['--enable-gpu', '--use-angle=d3d11'] },
            viewport: { width: 1920, height: 1080 },
          },
        },
      ]
    : ['chromium', 'firefox', 'webkit'].map((name) => ({
        name,
        use: { browserName: name as 'chromium' | 'firefox' | 'webkit' },
      })),
  webServer: {
    cwd: process.cwd(),
    command: 'node tests/browser/labs-server.mjs',
    url: 'http://127.0.0.1:4189/labs/labs.html',
  },
});
