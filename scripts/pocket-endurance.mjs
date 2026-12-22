import { chromium, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import sirv from 'sirv';

const seconds = Number(process.argv[2] ?? 900);
if (!Number.isInteger(seconds) || seconds < 1 || seconds > 1800) throw Error('Seconds per mode');
const server = createServer(sirv('.ignite/multiplayer'));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-precise-memory-info'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
let sockets = 0;
page.on('pageerror', (e) => errors.push(e.message));
page.on('websocket', () => sockets++);
const report = { version: browser.version(), seconds, errors, games: [] };
const click = (id) => page.locator('#' + id).click({ timeout: 20000 });
const snap = (name) =>
  page.screenshot({ path: 'output/playwright/pocket-endurance/' + name + '.jpg', quality: 90 });
try {
  await page.goto('http://127.0.0.1:' + server.address().port);
  await click('confirm');
  await page.locator('#duel').waitFor();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  await page.reload();
  await click('confirm');
  for (const mode of ['local', 'duel']) {
    const start = Date.now();
    let n = 0;
    do {
      const variant = n % 2 ? 'nine' : 'eight';
      const mark = Date.now();
      await click(mode);
      await page.locator('[name=style][value=chaos]').check();
      await page.locator('[name=variant][value=' + variant + ']').check();
      if (mode === 'duel') await page.locator('[name=level][value=normal]').check();
      if (!n) await snap(mode + '-setup');
      await click('play');
      await page.locator('#surface[data-ready]').waitFor();
      let shots = 0,
        steps = 0;
      while (++steps < 65) {
        const target = page.locator('#place,#shoot,#skip,#again').first();
        await target.waitFor({ timeout: 20000 });
        const id = await target.getAttribute('id');
        if (id === 'again') break;
        if (id === 'shoot') {
          await page.locator('#power').fill(shots ? '25' : '85');
          shots++;
        }
        if (!n && id === 'skip' && shots === 1) await snap(mode + '-shot');
        await click(id);
      }
      expect(shots).toBe(mode === 'local' ? 12 : 6);
      await expect(page.locator('#dialog')).toBeVisible();
      if (!n) await snap(mode + '-result');
      const metrics = await page.evaluate(() => ({
        heap: performance.memory.usedJSHeapSize,
        limit: performance.memory.jsHeapSizeLimit,
        cpu: performance.getEntriesByName('pocket:cpu').length,
        canvases: document.querySelectorAll('canvas').length,
        webgl: !!document.querySelector('#surface').getContext('webgl2'),
      }));
      if (
        metrics.heap > 0.75 * metrics.limit ||
        metrics.canvases !== 1 ||
        !metrics.webgl ||
        errors.length ||
        sockets
      )
        throw Error('Endurance stop');
      await click('exit');
      await page.locator('#duel').waitFor();
      report.games.push({
        mode,
        variant,
        shots,
        elapsed: Date.now() - start,
        duration: Date.now() - mark,
        ...metrics,
      });
      writeFileSync('.ignite/pocket-endurance-' + seconds + '.json', JSON.stringify(report));
      if (++n % 10 === 1) console.info(mode, n, Date.now() - start, metrics.heap);
    } while (Date.now() - start < seconds * 1000);
  }
  console.info('Complete', report.games.length, sockets);
} finally {
  await browser.close();
  server.close();
}
