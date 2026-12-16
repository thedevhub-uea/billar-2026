import { test, expect } from '@playwright/test';
import type { Lab } from '../../src/labs/lab';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
declare global {
  interface Window {
    lab: Lab;
  }
}
const demos = ['city', 'obby', 'drive', 'physics', 'water', 'materials', 'adventure', 'vfx'];
for (const demo of demos)
  test(demo, async ({ page, browser, browserName }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    await page.goto('/labs/labs.html?demo=' + demo + '&test&quality=medium');
    const hasGL = await page.evaluate(
      () => !!document.createElement('canvas').getContext('webgl2'),
    );
    test.skip(!hasGL, 'WebGL2 unavailable');
    await page.waitForFunction(
      () => document.body.dataset.ready || document.body.dataset.failed,
      null,
      { timeout: 25000 },
    );
    expect(errors).toEqual([]);
    const data = await page.evaluate(async (extended) => {
      const warmup = extended ? 60 : 4,
        frames = extended ? 300 : 20;
      const { stage, physics } = window.lab;
      const r = stage.renderer,
        gl = r.getContext(),
        ext = gl.getExtension('WEBGL_debug_renderer_info');
      const times: number[] = [];
      const now = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
      let prev = await now();
      for (let i = 0; i < warmup + frames; i++) {
        const t = await now();
        if (i >= warmup) times.push(t - prev);
        prev = t;
      }
      const dt = times.reduce((a, b) => a + b, 0);
      times.sort((a, b) => a - b);
      return {
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
        width: r.domElement.width,
        height: r.domElement.height,
        dpr: devicePixelRatio,
        warmup,
        profile: 'medium',
        backend: 'WebGL2',
        startMs: performance.getEntriesByName('ignite-first-frame')[0]?.startTime,
        dt,
        fps: (frames * 1000) / dt,
        p50: times[Math.ceil(frames * 0.5) - 1],
        p95: times[Math.ceil(frames * 0.95) - 1],
        p99: times[Math.ceil(frames * 0.99) - 1],
        calls: r.info.render.calls,
        triangles: r.info.render.triangles,
        memory: r.info.memory,
        bodies: physics?.world.raw.bodies.len() ?? 0,
        times,
        tick: stage.tick,
      };
    }, testInfo.project.name === 'd3d');
    console.info(demo, browserName, data.gpu, data.fps, data.calls);
    if (demo === 'city') expect(data.calls).toBeLessThan(250);
    if (demo === 'vfx' || demo === 'materials')
      expect(
        await page.evaluate(() =>
          performance.getEntriesByType('resource').some((e) => /\/(physics|rapier)-/.test(e.name)),
        ),
      ).toBe(false);
    expect(data.tick).toBeGreaterThan(1);
    expect(data.calls).toBeGreaterThan(0);
    expect(data.triangles).toBeGreaterThan(0);
    if (process.env.IGNITE_REPORT) {
      const dest = 'docs/ignite/reports/browser';
      mkdirSync(dest, { recursive: true });
      writeFileSync(
        dest + '/' + testInfo.project.name + '-' + demo + '.json',
        JSON.stringify(
          {
            ...data,
            errors,
            demo,
            browserName,
            version: browser.version(),
            commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
          },
          null,
          2,
        ) + '\n',
      );
    }
    await page.screenshot({
      path: 'output/playwright/' + testInfo.project.name + '-' + demo + '.png',
    });
    if (demo === 'physics') {
      await page.keyboard.press('Space');
      await expect(page.locator('#result')).toContainText('1', { timeout: 8000 });
    }
    if (demo === 'city') {
      await page.keyboard.press('e');
      await page.waitForFunction(() => {
        let disabled = false;
        window.lab.world.raw.forEachRigidBody((b) => {
          if (!b.isEnabled()) disabled = true;
        });
        return disabled;
      });
    }
    if (demo === 'drive' || demo === 'obby' || demo === 'adventure') {
      const before = await page.evaluate(() => window.lab.stage.camera.position.z);
      await page.keyboard.down('w');
      await page.waitForFunction((z) => window.lab.stage.camera.position.z < z - 0.65, before, {
        timeout: 10000,
      });
      await page.keyboard.up('w');
    }
    if (demo === 'water' || demo === 'vfx' || demo === 'materials') {
      const before = await page.locator('#result').innerText();
      await page.locator('#level').fill('65');
      await expect(page.locator('#result')).not.toHaveText(before);
    }
    await page.setViewportSize({ width: 480, height: 680 });
    await page.waitForFunction(() => window.lab.stage.camera.aspect < 1);
    expect(errors).toEqual([]);
    await page.evaluate(() => window.lab.stage.dispose());
  });
test('Pocket Chaos sandbox', async ({ page }) => {
  await page.goto('/game/index.html?test=1');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  await page.waitForFunction(() => 'app' in window || document.querySelector('#problem'));
  await expect(page.locator('#problem')).toHaveCount(0);
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.screenshot({ path: 'output/playwright/pocket.png' });
});

test('restore WebGL context and resume simulation', async ({ page }) => {
  await page.goto('/labs/labs.html?demo=vfx&test&quality=medium&adaptive');
  const supported = await page.evaluate(
    () =>
      !!document.createElement('canvas').getContext('webgl2')?.getExtension('WEBGL_lose_context'),
  );
  test.skip(!supported, 'Context loss extension unavailable');
  await page.waitForFunction(() => window.lab?.stage.tick > 1);
  const tick = await page.evaluate(async () => {
    const { stage } = window.lab;
    const ext = stage.renderer.getContext().getExtension('WEBGL_lose_context')!;
    const lost = new Promise<void>((resolve) =>
      stage.canvas.addEventListener('webglcontextlost', () => resolve(), { once: true }),
    );
    ext.loseContext();
    await lost;
    const tick = stage.tick;
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (stage.tick !== tick) throw Error('Simulation ran while context lost');
    ext.restoreContext();
    return tick;
  });
  await page.waitForFunction((t) => window.lab.stage.tick > t + 2, tick);
  expect(await page.evaluate(() => window.lab.stage.renderer.info.render.calls)).toBeGreaterThan(0);
});
test('SDK GLB loading, repeated stages and compute parity', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/templates/probe/dist/index.html');
  await page.waitForFunction(
    () => document.body.dataset.result || document.body.dataset.error,
    null,
    { timeout: 30000 },
  );
  const state = await page.evaluate(() => ({ ...document.body.dataset }));
  console.info('SDK probe', state);
  expect(state.error).toBeUndefined();
  expect(state.result).toMatch(/^(webgpu|webgl2)\/(gpu|cpu)$/);
  expect(errors).toEqual([]);
});
for (const name of ['first', 'physics', 'obby', 'adventure', 'drive', 'city'])
  test('consumer ' + name, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/templates/' + name + '/dist/index.html');
    await page.waitForFunction(() => document.querySelector('canvas')?.hasAttribute('data-engine'));
    if (name !== 'first') await expect(page.locator('#meter')).toContainText('fps');
    expect(errors).toEqual([]);
  });
