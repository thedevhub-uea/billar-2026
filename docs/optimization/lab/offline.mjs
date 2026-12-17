import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import process from 'node:process';
import sirv from 'sirv';
const root = process.argv[2];
if (!root) throw Error('Pass the isolated production build directory');
const serve = sirv(root);
const prefix = '/club/pocket-chaos/';
const server = createServer((req, res) => {
  if (!req.url.startsWith(prefix)) {
    res.writeHead(404);
    res.end();
    return;
  }
  req.url = req.url.slice(prefix.length - 1);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; object-src 'none'",
  );
  serve(req, res);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const base = 'http://127.0.0.1:' + server.address().port + prefix;
  await page.goto(base);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const keys = await page.evaluate(async () =>
    (await Promise.all((await caches.keys()).map(async (id) => (await caches.open(id)).keys())))
      .flat()
      .map((r) => new URL(r.url).pathname),
  );
  assert(keys.some((p) => p.includes('solver.worker')));
  assert(keys.every((p) => p.startsWith('/club/pocket-chaos/')));
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#ui').childElementCount > 0);
  assert(await page.evaluate(() => !!document.querySelector('canvas').getContext('webgl2')));
  assert.deepEqual(errors, []);
  console.info(
    'Offline reload, same-origin worker cache, strict script CSP and nosniff passed',
    keys.length,
  );
} finally {
  await browser?.close();
  server.close();
}
