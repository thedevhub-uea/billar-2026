// One visible workload at a time. Exercise a fresh document for each change of scene.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import process from 'node:process';
import sirv from 'sirv';
import { serve } from './ignite-nexus.mjs';

const duration = Number(process.argv[2] ?? 900);
if (!Number.isInteger(duration) || duration < 10 || duration > 3600) throw RangeError('Duration');
const city = createServer(sirv('.ignite/labs'));
city.listen(0, '127.0.0.1');
await once(city, 'listening');
const host = await serve();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const report = {
    sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    browser: browser.version(),
    duration,
    errors: [],
    runs: [],
  };
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  await ctx.newPage();
  const scenes = ['city', 'station', 'city', 'night', 'city', 'reflection'];
  const length = Math.min(60, duration / 2);
  let elapsed = 0;
  for (let i = 0; elapsed < duration; i++) {
    const scene = scenes[i % scenes.length];
    const travel = scene === 'city';
    const quality = i % 4 < 2 ? 'medium' : 'high';
    const url = travel
      ? 'http://127.0.0.1:' + city.address().port + '/labs.html?test&trace&demo=city'
      : 'http://' + host.address + '/nexus.html?test&tour&view=' + scene;
    const page = await ctx.newPage();
    page.on('pageerror', (err) => report.errors.push(err.message));
    page.on('console', (e) => {
      if (e.type() === 'error') report.errors.push(e.text().slice(0, 200));
    });
    try {
      await page.goto(url + '&quality=' + quality);
      await page.waitForFunction(() => (window.lab?.stage ?? window.nexus?.s)?.tick >= 60);
      if (travel) {
        await page.keyboard.press('e');
        await page.keyboard.down('w');
      }
      const seconds = Math.min(length, duration - elapsed);
      const data = await page.evaluate(async (seconds) => {
        const stage = window.lab?.stage ?? window.nexus.s;
        const r = stage.renderer,
          gl = r.getContext();
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
        const start = await next(),
          tick = stage.tick,
          dropped = stage.droppedSeconds;
        let prev = start,
          min = Infinity,
          max = -Infinity,
          lastSample = start - 1000;
        const tenths = [],
          resources = [];
        while (prev - start < seconds * 1000) {
          const t = await next(),
            z = stage.camera.position.z;
          if (gl.isContextLost() || !Number.isFinite(z) || t - prev > 3000)
            throw Error('Rendering stalled');
          min = Math.min(min, z);
          max = Math.max(max, z);
          tenths.push(Math.round((t - prev) * 10));
          if (t - lastSample >= 1000) {
            lastSample = t;
            const heap = performance.memory;
            const bodies = window.lab?.world.raw.bodies.len();
            resources.push({
              t,
              z,
              heap: heap?.usedJSHeapSize,
              ...r.info.memory,
              programs: r.info.programs.length,
              bodies,
              calls: r.info.render.calls,
              triangles: r.info.render.triangles,
              pending: window.nexus?.city.stream.pending,
            });
            if (
              bodies > 180 ||
              (heap && heap.usedJSHeapSize > 0.8 * heap.jsHeapSizeLimit) ||
              r.info.memory.geometries > 200
            )
              throw Error('Resource pressure');
          }
          prev = t;
        }
        const data = {
          ms: prev - start,
          ticks: stage.tick - tick,
          dropped: stage.droppedSeconds - dropped,
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          min,
          max,
          tenths,
          resources,
          errors: window.nexus?.city.stream.errors ?? 0,
        };
        stage.dispose();
        return data;
      }, seconds);
      elapsed += seconds;
      report.runs.push({ scene, quality, ...data });
      console.info(scene, quality, elapsed, data.tenths.length, data.min, data.max);
      if (
        !data.ticks ||
        data.errors ||
        report.errors.length ||
        (seconds >= 5 && data.max - data.min < 1)
      )
        throw Error('Unstable scene');
    } finally {
      await page.close();
      writeFileSync('.ignite/endurance-' + duration + '.json', JSON.stringify(report) + '\n');
    }
  }
} finally {
  await browser?.close();
  await host.close();
  city.close();
}
