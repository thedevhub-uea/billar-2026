// Measure built demos at fixed simulation cost. This is separate from real-time travel.
import { chromium, firefox, webkit } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { platform, arch, release, cpus } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import sirv from 'sirv';

const [channel = 'chrome', suite = 'demos', dir = '.ignite/frames'] = process.argv.slice(2);
const demos = ['city', 'drive', 'physics', 'obby', 'water', 'materials', 'adventure', 'vfx'];
if (
  !['chrome', 'chromium', 'firefox', 'webkit'].includes(channel) ||
  !['smoke', 'demos', 'matrix'].includes(suite)
)
  throw Error('Channel or suite');
const cases = [];
function add(name, quality = 'medium', width = 1920, lights = 1) {
  cases.push({ name, quality, width, height: (width * 9) / 16, lights });
}
if (suite === 'smoke') add('materials', 'low', 1280);
else {
  for (const name of demos) add(name);
  if (suite === 'matrix') {
    for (const name of ['city', 'materials', 'water', 'vfx']) {
      for (const width of [1280, 2560, 3840]) add(name, 'medium', width);
      for (const level of ['minimal', 'low', 'high', 'ultra']) add(name, level);
    }
    for (const n of [2, 4, 8]) add('materials', 'medium', 1920, n);
  }
}
const result = {
  schema: 1,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  platform: platform(),
  arch: arch(),
  os: release(),
  cpu: cpus()[0]?.model,
  driver: process.env.AUDIT_DRIVER ?? null,
  node: process.version,
  headless: !process.env.SHOW_BROWSER,
  channel,
  suite,
  records: [],
};
const server = createServer(sirv('.ignite/labs'));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await ({ firefox, webkit }[channel] ?? chromium).launch({
    headless: result.headless,
    ...(channel === 'chrome' ? { channel } : {}),
  });
  result.version = browser.version();
  mkdirSync(dir, { recursive: true });
  for (const settings of cases) {
    const { name, quality, width, height, lights } = settings;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    const watchdog = setTimeout(() => page.close(), 90000);
    try {
      await page.goto(
        'http://127.0.0.1:' +
          server.address().port +
          '/labs.html?test&demo=' +
          name +
          '&quality=' +
          quality,
      );
      await page.waitForFunction(() => window.lab?.stage.tick >= 2 || document.body.dataset.failed);
      const data = await page.evaluate(async ({ lights }) => {
        const { stage, physics } = window.lab;
        stage.stop();
        const { renderer: r, scene, camera, sun } = stage;
        const gl = r.getContext();
        const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        for (let i = 1; i < lights; i++) {
          const light = sun.clone();
          light.castShadow = false;
          light.intensity = sun.intensity / lights;
          light.position.x += i * 3;
          scene.add(light);
        }
        const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
        const samples = [],
          pending = [];
        let disjoint = 0;
        function drain() {
          if (!ext) return;
          if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
            for (const [q] of pending) gl.deleteQuery(q);
            pending.length = 0;
            disjoint++;
          }
          while (pending.length && gl.getQueryParameter(pending[0][0], gl.QUERY_RESULT_AVAILABLE)) {
            const [q, row] = pending.shift();
            row[2] = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(q);
          }
        }
        let prev = await next();
        const warmup = 60,
          count = 180;
        const initialTick = stage.tick,
          dropped = stage.droppedSeconds;
        for (let i = -warmup; i < count; i++) {
          const t = await next();
          drain();
          const q = i >= 0 && ext && pending.length < 8 ? gl.createQuery() : null;
          if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
          const start = performance.now();
          stage.advance(1 / 60);
          const cpu = performance.now() - start;
          const row = [
            t - prev,
            cpu,
            null,
            r.info.render.calls,
            r.info.render.triangles,
            r.info.render.points,
          ];
          if (q) {
            gl.endQuery(ext.TIME_ELAPSED_EXT);
            pending.push([q, row]);
          }
          if (i >= 0) samples.push(row);
          prev = t;
          if (gl.isContextLost() || (i >= 30 && samples.slice(-30).every((a) => a[0] > 200)))
            throw Error('Context loss or sustained stall');
        }
        for (let i = 0; i < 8 && pending.length; i++) {
          await next();
          drain();
        }
        for (const [q] of pending) gl.deleteQuery(q);
        const stats = (k) => {
          const values = samples
            .map((r) => r[k])
            .filter(Number.isFinite)
            .sort((a, b) => a - b);
          return {
            count: values.length,
            ms: [0.5, 0.9, 0.95, 0.99].map((q) => values[Math.ceil(q * values.length) - 1] ?? null),
          };
        };
        const materials = new Set();
        let instances = 0;
        scene.traverseVisible((node) => {
          if (node.material)
            for (const m of Array.isArray(node.material) ? node.material : [node.material])
              materials.add(m);
          if (node.isInstancedMesh) instances += node.count;
        });
        const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'hidden';
        const record = {
          renderer,
          backend: 'WebGL2',
          dpr: devicePixelRatio,
          css: [innerWidth, innerHeight],
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          camera: camera.position.toArray(),
          timer: Boolean(ext),
          disjoint,
          warmup,
          initialTick,
          ticks: stage.tick - initialTick,
          droppedSeconds: stage.droppedSeconds - dropped,
          fps: (1000 * count) / samples.reduce((sum, row) => sum + row[0], 0),
          interval: stats(0),
          cpu: stats(1),
          gpu: stats(2),
          samples,
          instances,
          materials: materials.size,
          ...r.info.memory,
          programs: r.info.programs.length,
          heap: performance.memory?.usedJSHeapSize ?? null,
          bodies: physics?.world.raw.bodies.len() ?? 0,
          shadow: sun.castShadow ? sun.shadow.mapSize.x : 0,
          error: gl.getError(),
        };
        stage.dispose();
        return record;
      }, settings);
      result.records.push({ ...settings, ...data, errors });
      writeFileSync(join(dir, channel + '-' + suite + '.json'), JSON.stringify(result) + '\n');
      console.info(
        name,
        quality,
        width,
        lights,
        data.fps.toFixed(2),
        data.interval.ms[2],
        data.gpu.ms[2],
      );
      if (data.error || errors.length || data.ticks !== 240 || data.fps < 5)
        throw Error('Invalid run: ' + errors.join(', '));
    } finally {
      clearTimeout(watchdog);
      await page.close();
    }
  }
} finally {
  await browser?.close();
  server.close();
}
