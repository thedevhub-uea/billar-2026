import { build } from 'vite';
import { chromium, firefox, webkit } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
const [channel = 'chrome', reps = '10'] = process.argv.slice(2);
const built = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  base: './',
  resolve: { alias: { '@shared': resolve('shared') } },
  build: {
    write: false,
    rollupOptions: {
      input: resolve('docs/optimization/lab/latency-page.mjs'),
      preserveEntrySignatures: 'strict',
    },
  },
});
const files = (Array.isArray(built) ? built[0] : built).output;
const entry = files.find((f) => f.isEntry);
const browser = await ({ firefox, webkit }[channel] ?? chromium).launch({
  headless: true,
  ...(channel === 'chrome' ? { channel } : {}),
});
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const file = files.find((f) => f.fileName === url.pathname.slice(1));
    if (file)
      return route.fulfill({ contentType: 'text/javascript', body: file.code ?? file.source });
    if (url.pathname !== '/') return route.fulfill({ status: 404 });
    return route.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas><input hidden type=checkbox>',
    });
  });
  page.on('pageerror', console.error);
  await page.goto('http://127.0.0.1/');
  const data = await page.evaluate(
    async ([entry, n]) => (await import('/' + entry)).sample(n),
    [entry.fileName, +reps],
  );
  const summary = {};
  for (const id of new Set(data.samples.map((s) => s.id))) {
    const rows = data.samples.filter((s) => s.id === id && !s.warmup);
    summary[id] = {};
    for (const metric of ['start', 'end', 'received', 'playback', 'movement', 'frame']) {
      const ms = rows.map((s) => s[metric]).sort((a, b) => a - b);
      summary[id][metric] = [0.5, 0.9, 0.95, 0.99].map((p) => ms[Math.ceil(p * ms.length) - 1]);
    }
    console.info(id, summary[id].frame);
  }
  const dir = process.env.AUDIT_OUT || 'test-results';
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    resolve(dir, channel + '-latency.json'),
    JSON.stringify(
      {
        schema: 1,
        commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
        channel,
        headless: true,
        version: browser.version(),
        unit: 'ms since command',
        percentiles: [50, 90, 95, 99],
        summary,
        ...data,
      },
      null,
      2,
    ) + '\n',
  );
} finally {
  await browser.close();
}
