import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cpus, release, platform } from 'node:os';

function save(name: string, version: string, data: unknown) {
  const record = {
    schema: 1,
    arch: process.arch,
    headless: true,
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    cpu: cpus()[0]?.model,
    os: platform() + ' ' + release(),
    version,
    data,
  };
  console.info(name, data);
  const root = process.env.IGNITE_REPORT_DIR ?? 'docs/ignite/reports';
  if (process.env.IGNITE_REPORT) mkdirSync(root, { recursive: true });
  if (process.env.IGNITE_REPORT)
    writeFileSync(root + '/' + name + '.json', JSON.stringify(record, null, 2) + '\n');
}

for (const radius of [1, 2, 4])
  test('city radius ' + radius, async ({ page, browser }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    await page.goto('/labs/labs.html?demo=city&test&quality=medium&radius=' + radius);
    await page.waitForFunction(() => window.lab?.stage.tick >= 60);
    await page.keyboard.press('e');
    await page.keyboard.down('w');
    const data = await page.evaluate(
      async (duration) => {
        const { stage, world } = window.lab;
        const r = stage.renderer,
          gl = r.getContext(),
          ext = gl.getExtension('WEBGL_debug_renderer_info');
        const next = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
        const start = await next(),
          z = stage.camera.position.z,
          tick = stage.tick,
          dropped = stage.droppedSeconds;
        const samples: number[] = [],
          checkpoints = [];
        let prev = start,
          peakBodies = 0,
          peakGeometry = 0,
          peakCalls = 0;
        while (prev - start < duration) {
          const t = await next();
          samples.push(t - prev);
          prev = t;
          peakBodies = Math.max(peakBodies, world.raw.bodies.len());
          peakGeometry = Math.max(peakGeometry, r.info.memory.geometries);
          peakCalls = Math.max(peakCalls, r.info.render.calls);
          if (t - start >= 5000 * (checkpoints.length + 1))
            checkpoints.push({
              elapsed: t - start,
              distance: z - stage.camera.position.z,
              geometries: r.info.memory.geometries,
              textures: r.info.memory.textures,
              bodies: world.raw.bodies.len(),
            });
        }
        const dt = prev - start;
        samples.sort((a, b) => a - b);
        const pct = (q: number) => samples[Math.ceil(samples.length * q) - 1];
        const data = {
          gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
          width: stage.canvas.width,
          height: stage.canvas.height,
          dpr: devicePixelRatio,
          profile: 'medium',
          backend: 'WebGL2',
          warmupTicks: tick,
          dt,
          frames: samples.length,
          fps: (samples.length * 1000) / dt,
          p50: pct(0.5),
          p95: pct(0.95),
          p99: pct(0.99),
          max: pct(1),
          over16: samples.filter((x) => x > 1000 / 60).length,
          ticks: stage.tick - tick,
          droppedSeconds: stage.droppedSeconds - dropped,
          peakBodies,
          peakGeometry,
          peakCalls,
          checkpoints,
        };
        stage.dispose();
        return data;
      },
      radius === 2 ? 60000 : 5000,
    );
    save('travel-' + radius, browser.version(), { ...data, errors });
    expect(errors).toEqual([]);
    expect(data.peakBodies).toBeLessThan(180);
    expect(data.peakGeometry).toBeLessThan(100);
    expect(data.checkpoints.at(-1)?.distance).toBeGreaterThan(radius === 2 ? 600 : 25);
    await expect(page.locator('#result')).toContainText('Destino alcanzado');
  });

test('same water frame with independent PCF and environment switches', async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.goto('/labs/labs.html?demo=water&test&quality=medium');
  await page.waitForFunction(() => window.lab?.stage.tick >= 60);
  const data = await page.evaluate(async () => {
    const { stage } = window.lab;
    stage.stop();
    const { scene, camera, renderer: r } = stage,
      env = scene.environment;
    const gl = r.getContext() as WebGL2RenderingContext,
      ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      info = gl.getExtension('WEBGL_debug_renderer_info');
    const results = [];
    for (const shadow of [false, true])
      for (const reflection of [false, true]) {
        scene.environment = reflection ? env : null;
        r.shadowMap.enabled = shadow;
        stage.sun.castShadow = shadow;
        const gpu: number[] = [],
          cpu: number[] = [],
          times: number[] = [],
          pending: WebGLQuery[] = [];
        let prev = 0,
          disjoint = 0;
        for (let i = -30; i < 240; i++) {
          const t = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
          if (i >= 0) times.push(t - prev);
          prev = t;
          if (ext && gl.getParameter(ext.GPU_DISJOINT_EXT)) {
            for (const q of pending) gl.deleteQuery(q);
            pending.length = 0;
            disjoint++;
          }
          while (pending.length && gl.getQueryParameter(pending[0]!, gl.QUERY_RESULT_AVAILABLE)) {
            const q = pending.shift()!;
            gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
            gl.deleteQuery(q);
          }
          const query = ext && i >= 0 && pending.length < 8 ? gl.createQuery() : null;
          if (query) gl.beginQuery(ext!.TIME_ELAPSED_EXT, query);
          const start = performance.now();
          r.render(scene, camera);
          if (i >= 0) cpu.push(performance.now() - start);
          if (query) {
            gl.endQuery(ext!.TIME_ELAPSED_EXT);
            pending.push(query);
          }
        }
        for (const q of pending) gl.deleteQuery(q);
        const stats = (a: number[]) => {
          a.sort((x, y) => x - y);
          const p = (n: number) => a[Math.ceil(n * a.length) - 1] ?? null;
          return { n: a.length, p50: p(0.5), p95: p(0.95), p99: p(0.99) };
        };
        const dt = times.reduce((a, b) => a + b, 0);
        results.push({
          shadow,
          reflection,
          warmup: 30,
          dt,
          fps: (times.length * 1000) / dt,
          interval: stats(times),
          submit: stats(cpu),
          gpu: stats(gpu),
          disjoint,
          calls: r.info.render.calls,
        });
      }
    const data = {
      gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown',
      width: stage.canvas.width,
      height: stage.canvas.height,
      dpr: devicePixelRatio,
      backend: 'WebGL2',
      tick: stage.tick,
      profile: 'medium',
      results,
    };
    stage.dispose();
    return data;
  });
  save('water-passes', browser.version(), { ...data, errors });
  expect(errors).toEqual([]);
  for (const result of data.results) expect(result.calls).toBeGreaterThan(0);
});

test('packaged project startup to first painted canvas opportunity', async ({ browser }) => {
  const stats = [];
  for (const name of ['first', 'physics', 'obby', 'adventure', 'drive', 'city', 'visual']) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/templates/' + name + '/dist/index.html', { waitUntil: 'commit' });
    const ms = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          function check() {
            if (document.querySelector('canvas[data-engine]'))
              requestAnimationFrame(() => resolve(performance.now()));
            else requestAnimationFrame(check);
          }
          requestAnimationFrame(check);
        }),
    );
    const resources = await page.evaluate(() =>
      [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ].map((entry) => {
        const { transferSize, encodedBodySize, decodedBodySize } =
          entry as PerformanceResourceTiming;
        return {
          file: new URL(entry.name).pathname,
          transferSize,
          encodedBodySize,
          decodedBodySize,
        };
      }),
    );
    expect(resources.some((r) => r.file.endsWith('.js'))).toBe(true);
    stats.push({ name, ms, resources, errors });
    expect(errors).toEqual([]);
    await page.close();
  }
  save('startup', browser.version(), stats);
});

test('100 stage lifetimes including context recovery at every quality', async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/templates/probe/dist/index.html?soak');
  await page.waitForFunction(() => document.body.dataset.lifecycle || document.body.dataset.error);
  const state = await page.evaluate(() => ({ ...document.body.dataset }));
  expect(state.error).toBeUndefined();
  const data = JSON.parse(state.lifecycle!) as {
    quality: string;
    restore: boolean;
    geometries: number;
    textures: number;
    programs: number;
  }[];
  save('lifetimes', browser.version(), { data, errors });
  expect(errors).toEqual([]);
  expect(data).toHaveLength(100);
  expect(data.filter((d) => d.restore).map((d) => d.quality)).toEqual([
    'minimal',
    'low',
    'medium',
    'high',
    'ultra',
  ]);
  const rest = data.filter((d) => !d.restore);
  for (const key of ['geometries', 'textures', 'programs'] as const)
    expect(new Set(rest.map((d) => d[key])).size).toBe(1);
});

test('each demo survives input, audio, quality reload and teardown', async ({ browser }) => {
  test.setTimeout(180000);
  const data = [];
  for (const demo of [
    'physics',
    'obby',
    'drive',
    'water',
    'materials',
    'adventure',
    'vfx',
    'city',
  ]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    await page.goto('/labs/labs.html?test&quality=medium&demo=' + demo);
    await page.waitForFunction(() => window.lab?.stage.tick >= 10);
    await page.locator('#sound').click();
    await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
    const audio = await page.evaluate(() => window.lab.music?.context.state);
    expect(audio).toBe('running');
    await page.locator('#sound').click();
    await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('r');
    await page.locator('#quality').selectOption('low');
    await page.waitForURL(/quality=low/);
    await page.waitForFunction(
      () => window.lab?.stage.scaleRatio === 0.85 && window.lab.stage.tick >= 10,
    );
    const stats = await page.evaluate(async () => {
      const { stage, physics } = window.lab;
      const calls = stage.renderer.info.render.calls;
      const width = stage.canvas.width;
      const tick = stage.tick;
      stage.dispose();
      stage.dispose();
      if (
        document.querySelector<HTMLInputElement>('#level')?.oninput ||
        document.querySelector<HTMLButtonElement>('#sound')?.onclick
      )
        throw Error('Retained lab handler');
      await new Promise((resolve) => setTimeout(resolve, 100));
      return {
        width,
        calls,
        tick,
        stopped: stage.destroyed && stage.tick === tick,
        physicsDisposed: physics?.world.disposed ?? null,
      };
    });
    expect(stats.stopped).toBe(true);
    expect(stats.calls).toBeGreaterThan(0);
    expect(stats.physicsDisposed).toBe(['vfx', 'materials'].includes(demo) ? null : true);
    expect(errors).toEqual([]);
    data.push({ demo, audio, ...stats, errors });
    await page.close();
  }
  save('sessions', browser.version(), data);
});

test('compare local terrain sectors and transferable worker buffers', async ({ page, browser }) => {
  await page.goto('/templates/probe/dist/index.html?tiles');
  await page.waitForFunction(() => document.body.dataset.tiles || document.body.dataset.error);
  const state = await page.evaluate(() => ({ ...document.body.dataset }));
  expect(state.error).toBeUndefined();
  const data = JSON.parse(state.tiles!);
  expect(data.results).toHaveLength(3);
  save('tiles', browser.version(), data);
});
