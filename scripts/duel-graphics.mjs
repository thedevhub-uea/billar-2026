import { chromium } from '@playwright/test';
import process from 'node:process';
import { preview } from 'vite';
const server = await preview({
  configFile: 'tests/browser/vite.config.ts',
  preview: { host: '127.0.0.1', port: 4191 },
});
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-precise-memory-info'],
});
try {
  const rate = Number(process.argv[2] ?? 1);
  for (const profile of rate > 1 ? ['Low'] : ['Low', 'Medium', 'High', 'Ultra']) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.setDefaultTimeout(90000);
    if (rate > 1)
      await (
        await page.context().newCDPSession(page)
      ).send('Emulation.setCPUThrottlingRate', { rate });
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator('#confirm').waitFor();
    const gate = await page.evaluate(() => performance.now());
    await page.locator('[value=' + profile + ']').check();
    await page.locator('#confirm').click();
    await page.locator('#duel').click();
    await page.evaluate(() => performance.mark('start'));
    await page.locator('#play').click();
    await page.locator('#surface[data-ready]').waitFor();
    const stats = await page.evaluate(async () => {
      const gl = document.querySelector('#surface').getContext('webgl2');
      if (!gl) throw Error('Missing WebGL2');
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
      const first =
        performance.getEntriesByName('pocket:frame')[0].startTime -
        performance.getEntriesByName('start')[0].startTime;
      const times = [];
      let last;
      while (times.length < 60) {
        const t = await new Promise((r) => requestAnimationFrame(r));
        if (last) times.push(t - last);
        last = t;
      }
      times.sort((a, b) => a - b);
      return {
        gpu,
        first,
        fps: 60000 / times.reduce((a, b) => a + b),
        p95: times[56],
        p99: times[59],
        heap: performance.memory?.usedJSHeapSize,
        width: gl.drawingBufferWidth,
      };
    });
    console.info(profile, browser.version(), gate, JSON.stringify(stats));
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
