// Cold page startup with a fresh browser context per observation.
// Optional reference is a previous local build under .ignite/initial-early.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { audit, root } from './verify.mjs';
import sirv from 'sirv';
import assert from 'node:assert/strict';

function sizes(path) {
  const html = readFileSync(join(path, 'index.html'), 'utf8');
  const assets = join(path, 'assets');
  const files = readdirSync(assets)
    .filter((name) => name.endsWith('.js'))
    .map((name) => {
      const data = readFileSync(join(assets, name));
      return {
        name,
        entry: html.includes(name),
        raw: data.length,
        gzip: gzipSync(data, { level: 9 }).length,
        brotli: brotliCompressSync(data).length,
      };
    });
  return {
    files,
    totals: Object.fromEntries(
      ['raw', 'gzip', 'brotli'].map((key) => [
        key,
        files.reduce((sum, file) => sum + file[key], 0),
      ]),
    ),
  };
}
audit();
const paths = { current: join(root, 'web') };
if (existsSync('.ignite/initial-early/index.html')) paths.reference = '.ignite/initial-early';
const order = paths.reference
  ? ['reference', 'current', 'current', 'reference', 'current', 'reference', 'reference', 'current']
  : Array(4).fill('current');
const browser = await chromium.launch({ channel: 'chromium' });
const result = { version: browser.version(), bundles: {}, rows: [] };
try {
  for (const [key, path] of Object.entries(paths)) result.bundles[key] = sizes(path);
  for (const key of order) {
    const server = createServer(sirv(paths[key]));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    try {
      const errors = [];
      page.on('pageerror', () => errors.push('pageerror'));
      await page.goto('http://127.0.0.1:' + server.address().port + '/');
      await page.locator('#confirm').waitFor();
      const menu = await page.evaluate(() => performance.now());
      await page.locator('[name=quality][value=Low]').check();
      await page.locator('#confirm').click();
      await page.locator('#duel').waitFor();
      const lobby = await page.evaluate(() => performance.now());
      await page.locator('#duel').click();
      await page.locator('[name=variant][value=eight]').check();
      await page.locator('#play').click();
      await page.locator('#surface[data-ready=true]').waitFor();
      const sample = await page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return {
          fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
          table: performance.now(),
          heap: performance.memory?.usedJSHeapSize,
        };
      });
      assert.deepEqual(errors, []);
      result.rows.push({ key, menu, lobby, ...sample });
    } finally {
      await page.close();
      server.closeAllConnections();
      server.close();
    }
  }
  writeFileSync('.ignite/startup.json', JSON.stringify(result));
  console.info('Startup observations', result.rows.length);
} finally {
  await browser.close();
}
