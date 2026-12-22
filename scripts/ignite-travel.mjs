import { chromium, firefox, webkit } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { arch, platform, release } from 'node:os';
import { resolve } from 'node:path';
import process from 'node:process';
import sirv from 'sirv';
const [
  channel = 'chrome',
  seconds = '60',
  width = '1920',
  quality = 'medium',
  dest = '.ignite/travel',
] = process.argv.slice(2);
if (
  !['chromium', 'chrome', 'webkit', 'firefox'].includes(channel) ||
  !['1280', '1920', '2560', '3840'].includes(width) ||
  !['minimal', 'low', 'medium', 'high', 'ultra'].includes(quality) ||
  !(+seconds >= 5 && +seconds <= 3600)
)
  throw Error('Invalid settings');
const headless = !process.env.SHOW_BROWSER;
const native = process.env.IGNITE_NATIVE === '1';
if (native && headless) throw Error('Native viewport requires SHOW_BROWSER=1');
const viewport = native ? null : { width: +width, height: (+width * 9) / 16 };
const reference = process.env.IGNITE_REFERENCE === '1';
const fixed = process.env.IGNITE_FIXED === '1';
const server = createServer(sirv(reference ? '.ignite/pc-a-control' : '.ignite/labs'));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await ({ firefox, webkit }[channel] ?? chromium).launch({
    headless,
    ...(channel === 'chrome' ? { channel } : {}),
  });
  const page = await browser.newPage(
    native ? { viewport: null } : { viewport, deviceScaleFactor: 1 },
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.goto(
    'http://127.0.0.1:' +
      server.address().port +
      '/labs.html?test&demo=city&quality=' +
      quality +
      (process.env.IGNITE_TRACE ? '&trace' : ''),
  );
  await page.waitForFunction(() => window.lab?.stage.tick >= 60);
  const capabilities = await page.evaluate(() => {
    const { stage } = window.lab,
      gl = stage.renderer.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'hidden',
      dpr: devicePixelRatio,
      css: [innerWidth, innerHeight],
      display: [screen.width, screen.height],
      extensions: gl.getSupportedExtensions(),
      backend: 'WebGL2',
    };
  });
  const result = {
    schema: 1,
    reference,
    fixed,
    dirty: !!execFileSync('git', ['diff', '--name-only', 'HEAD', '--', 'src'], {
      encoding: 'utf8',
    }).trim(),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    node: process.version,
    platform: platform(),
    arch: arch(),
    os: release(),
    channel,
    version: browser.version(),
    headless,
    viewport,
    native,
    quality,
    ...capabilities,
    seconds: +seconds,
    errors,
    cycles: [],
  };
  mkdirSync(dest, { recursive: true });
  if (fixed) {
    await page.evaluate(() => window.lab.stage.stop());
    await page.keyboard.press('r');
    await page.evaluate(() => window.lab.stage.advance(1 / 60));
  }
  await page.keyboard.press('e');
  let elapsed = 0;
  while (elapsed < +seconds * 1000) {
    const index = result.cycles.length;
    if (index && index % 6 === 0) await page.keyboard.press('r');
    const key = index % 6 < 3 ? 'w' : 's';
    await page.keyboard.down(key);
    const cycle = await page.evaluate(
      async ([duration, scale, fixed]) => {
        const { world, stage } = window.lab,
          r = stage.renderer,
          gl = r.getContext();
        stage.setScale(scale);
        const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
        const start = await next(),
          startZ = stage.camera.position.z,
          tick = stage.tick,
          dropped = stage.droppedSeconds;
        let prev = start,
          maxBodies = 0,
          maxGeometries = 0,
          maxCalls = 0,
          transitions = 0,
          maxTransitionInterval = 0,
          last = Math.round(startZ / 32);
        const intervals = [];
        const spikes = [];
        const profile = stage.scene.userData.profile;
        const sample = (name) => profile?.latest?.(name);
        while (
          fixed ? intervals.length < Math.round((duration * 60) / 1000) : prev - start < duration
        ) {
          const t = await next();
          if (fixed) stage.advance(1 / 60);
          if (gl.isContextLost() || !Number.isFinite(stage.camera.position.z))
            throw Error('Lost renderer or invalid position');
          const cell = Math.round(stage.camera.position.z / 32);
          if ((cell !== last || t - prev > 16.67) && spikes.length < 256)
            spikes.push({
              t,
              cell,
              delta: t - prev,
              transition: cell !== last,
              update: sample('stream.update'),
              pending: sample('stream.pending'),
              physics: sample('cpu.physics'),
              render: sample('cpu.render'),
              fixed: sample('cpu.fixed'),
            });
          if (cell !== last) {
            transitions++;
            maxTransitionInterval = Math.max(maxTransitionInterval, t - prev);
            last = cell;
          }
          intervals.push(t - prev);
          maxBodies = Math.max(maxBodies, world.raw.bodies.len());
          maxGeometries = Math.max(maxGeometries, r.info.memory.geometries);
          maxCalls = Math.max(maxCalls, r.info.render.calls);
          prev = t;
        }
        const heap = performance.memory;
        if (heap && heap.usedJSHeapSize > 0.8 * heap.jsHeapSizeLimit) throw Error('Heap pressure');
        const tenths = intervals.map((ms) => Math.round(ms * 10));
        intervals.sort((a, b) => a - b);
        return {
          spikes,
          tenths,
          over: [16.67, 33.33, 50].map((limit) => intervals.filter((t) => t > limit).length),
          duration: prev - start,
          profile: stage.scene.userData.profile?.report(),
          ticks: stage.tick - tick,
          droppedSeconds: stage.droppedSeconds - dropped,
          frames: intervals.length,
          fps: (1000 * intervals.length) / (prev - start),
          ms: [0.5, 0.9, 0.95, 0.99, 1].map((q) => intervals[Math.ceil(intervals.length * q) - 1]),
          startZ,
          endZ: stage.camera.position.z,
          transitions,
          maxTransitionInterval,
          framebuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          scale,
          maxBodies,
          maxGeometries,
          maxCalls,
          ...r.info.memory,
          programs: r.info.programs.length,
          heap: heap?.usedJSHeapSize ?? null,
        };
      },
      [
        Math.min(15000, +seconds * 1000 - elapsed),
        index % 6 === 4 ? 0.8 : capScale(quality),
        fixed,
      ],
    );
    elapsed += fixed ? (cycle.frames * 1000) / 60 : cycle.duration;
    await page.keyboard.up(key);
    result.cycles.push({ elapsed, key, ...cycle });
    writeFileSync(resolve(dest, 'travel.json'), JSON.stringify(result, null, 2) + '\n');
    if (
      errors.length ||
      cycle.maxBodies > 180 ||
      cycle.maxGeometries > 150 ||
      cycle.fps < 5 ||
      !cycle.ticks
    )
      throw Error('Unstable city run');
    if (index % 20 === 0)
      console.info(index + 1, cycle.fps, cycle.endZ, cycle.maxBodies, cycle.heap);
  }
  await page.evaluate(() => window.lab.stage.dispose());
} finally {
  await browser?.close();
  server.close();
}
function capScale(quality) {
  return quality === 'low' ? 0.85 : quality === 'minimal' ? 0.65 : 1;
}
