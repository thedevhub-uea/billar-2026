import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { cpus, release } from 'node:os';
import process from 'node:process';
const server = await preview({
  configFile: 'tests/browser/vite.config.ts',
  preview: { host: '127.0.0.1', port: 4194, strictPort: true },
});
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-precise-memory-info'],
});
const folder = 'output/playwright/' + process.argv[2] + '/';
try {
  console.info(cpus()[0].model, release(), browser.version());
  for (const p of ['Low', 'High', 'High']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const snap = (name) =>
      page.screenshot({ path: folder + name + '.jpg', quality: 90, animations: 'disabled' });
    const click = (id) => page.locator('#' + id).click();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const task = async () =>
      (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')
        .value;
    await page.addInitScript(() => {
      const W = Worker;
      window.Worker = class extends W {
        postMessage(...args) {
          const start = performance.now();
          this.addEventListener(
            'message',
            () => performance.mark('response', { detail: performance.now() - start }),
            { once: true },
          );
          super.postMessage(...args);
        }
      };
    });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator('[name=quality][value=' + p + ']').check();
    await snap('gate');
    await click('confirm');
    await page.locator('#duel').waitFor();
    await snap('menu');
    await click('duel');
    await snap('duel');
    await page.locator('summary').click();
    await page.fill('#seed', 'acceptance');
    await click('play');
    await page.locator('#surface[data-ready]').waitFor();
    await click('place');
    await page.waitForTimeout(1400);
    await snap('hud');
    const start = await task();
    await click('shoot');
    await page.waitForSelector('#skip');
    const data = await page.evaluate(async () => {
      const events = [],
        start = performance.now();
      let t = start;
      while (t - start < 3600) {
        const now = await new Promise((r) => requestAnimationFrame(r));
        if (now > t) events.push(now - t);
        t = now;
      }
      const duration = events.reduce((a, b) => a + b, 0);
      events.sort((a, b) => a - b);
      const gl = document.querySelector('#surface').getContext('webgl2');
      return {
        webgl: !!gl,
        fps: (events.length * 1000) / duration,
        p95: events[Math.floor(events.length * 0.95)],
        p99: events[Math.floor(events.length * 0.99)],
        heap: performance.memory?.usedJSHeapSize,
        worker: performance.getEntriesByName('response').map((m) => m.detail),
      };
    });
    console.info(p, JSON.stringify({ ...data, mainTaskMs: 1000 * ((await task()) - start) }));
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
