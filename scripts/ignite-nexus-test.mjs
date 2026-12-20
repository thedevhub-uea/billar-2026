import { chromium, firefox, webkit } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { serve } from './ignite-nexus.mjs';
const [channel = 'chrome', suite = 'smoke', dest = 'output/playwright/nexus'] =
  process.argv.slice(2);
const host = await serve();
const results = {
  sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  channel,
  suite,
  records: [],
  errors: [],
};
mkdirSync(dest, { recursive: true });
let browser;
const save = () =>
  writeFileSync(dest + '/' + channel + '-' + suite + '.json', JSON.stringify(results) + '\n');
const error = (msg) => {
  results.errors.push(msg);
  console.error(String(msg).slice(0, 480));
};
async function open(view, quality = 'high', width = 1280, height = (width * 9) / 16) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => error(e.message));
  page.on('console', (e) => {
    if (e.type() === 'warning') {
      console.warn(e.text().slice(0, 200));
      if (e.text().includes('X3595'))
        results.gradientWarnings = (results.gradientWarnings ?? 0) + 1;
    }
    if (e.type() === 'error') error(e.text());
  });
  const url =
    'http://' +
    host.address +
    '/nexus.html?test&still&lang=es&view=' +
    view +
    '&quality=' +
    quality;
  await page.goto(url);
  await page.waitForFunction(
    () => window.nexus?.s.tick > 5 && !window.nexus.city.stream.pending,
    null,
    { timeout: 16000 },
  );
  return page;
}
const snap = (page, name) =>
  page.screenshot({ path: dest + '/' + channel + '-' + name + '.jpg', quality: 90 });
async function sample(page, view, quality, label, count = 90) {
  const record = await page.evaluate(async (count) => {
    const { s, profile, city, pipeline } = window.nexus;
    const r = s.renderer,
      gl = r.getContext();
    const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (let i = 0; i < 45; i++) await next();
    profile.clear();
    const rows = [];
    let prev = await next();
    for (let i = 0; i < count; i++) {
      const t = await next();
      rows.push(t - prev);
      prev = t;
    }
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
      dpr: devicePixelRatio,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      timer: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      calls: r.info.render.calls,
      triangles: r.info.render.triangles,
      programs: r.info.programs.length,
      ...r.info.memory,
      bytes: pipeline.bytes,
      fallback: pipeline.fallback ?? null,
      heap: performance.memory?.usedJSHeapSize ?? null,
      load: performance.getEntriesByType('navigation')[0].loadEventEnd,
      resources: performance
        .getEntriesByType('resource')
        .map((e) => [e.name.split('/').pop(), e.transferSize]),
      errors: city.stream.errors,
      adapter: gl.getError(),
      particles: city.fx.count,
      rows,
      profile: JSON.parse(profile.export('json')).map((p) => ({
        ...p,
        samples: p.samples.slice(-count),
      })),
      fps: (1000 * count) / rows.reduce((a, b) => a + b, 0),
    };
  }, count);
  results.records.push({ view, quality, label, ...record });
  save();
  console.info(
    view,
    quality,
    label,
    record.buffer,
    record.fps.toFixed(1),
    record.calls,
    record.adapter,
    record.fallback,
  );
  assert.equal(record.adapter, 0);
  assert.equal(record.errors, 0);
}
async function recover(page, view) {
  const start = Date.now();
  const ok = await page.evaluate(async () => {
    const { s } = window.nexus;
    const gl = s.renderer.getContext(),
      e = gl.getExtension('WEBGL_lose_context');
    if (!e) return false;
    const wait = (name) =>
      new Promise((resolve) =>
        s.canvas.addEventListener(name, () => resolve(true), { once: true }),
      );
    const lost = wait('webglcontextlost');
    e.loseContext();
    await lost;
    await new Promise((resolve) => setTimeout(resolve, 150));
    const restored = wait('webglcontextrestored');
    e.restoreContext();
    return Promise.race([
      restored,
      new Promise((resolve) => setTimeout(() => resolve(false), 5000)),
    ]);
  });
  results.recovery ??= {};
  results.recovery[view] = ok ? Date.now() - start : null;
  if (ok) await sample(page, view, 'high', 'restored', 20);
}
async function multiplayer(view) {
  const a = await open(view, 'low', 960, 540),
    b = await open(view, 'low', 960, 540);
  const ready = (page) =>
    page.waitForFunction(() => window.nexus.session?.prediction?.entities.size === 2);
  await Promise.all([ready(a), ready(b)]);
  const client = (page) => page.evaluate(() => window.nexus.session.prediction.id);
  const id = await client(a);
  if (view === 'table') {
    await a.locator('#shoot').click();
    await b.waitForFunction(() => !document.querySelector('#shoot').disabled);
    await snap(b, 'table');
    await b.locator('#shoot').click();
    await a.waitForFunction(() => !document.querySelector('#shoot').disabled);
  } else {
    await a.keyboard.down('KeyW');
    await b.waitForFunction((id) => window.nexus.session.prediction.entities.get(id)?.z < -0.5, id);
    await a.keyboard.up('KeyW');
    await snap(a, view);
  }
  await a.reload();
  await ready(a);
  assert.equal(await client(a), id);
  await a.close();
  await b.close();
  results[view] = true;
  console.info(view, 'two peers and resumed seat');
}
try {
  browser = await ({ webkit, firefox }[channel] ?? chromium).launch(
    ['chrome', 'msedge'].includes(channel) ? { channel } : {},
  );
  results.version = browser.version();
  if (suite === 'network') {
    for (const v of ['arena', 'table', 'drive', 'city', 'obby', 'network']) await multiplayer(v);
  } else if (suite === 'lifecycle') {
    const page = await open('station');
    results.cycles = await page.evaluate(async () => {
      const { pipeline, s } = window.nexus;
      const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const rows = [];
      for (let i = 0; i < 100; i++) {
        pipeline.configure({ effects: ['fxaa', 'bloom'], bloom: 0.1 });
        await next();
        const bytes = pipeline.bytes;
        if (!bytes || pipeline.fallback) throw Error('Graph unavailable');
        pipeline.configure({ effects: ['bloom', 'fxaa'], bloom: 0.4 });
        if (pipeline.bytes !== bytes) throw Error('Uniform update reset targets');
        await next();
        pipeline.configure({ effects: [] });
        await next();
        if (pipeline.bytes || s.renderer.getContext().isContextLost())
          throw Error('Graph not released');
        rows.push({
          ...s.renderer.info.memory,
          programs: s.renderer.info.programs.length,
          heap: performance.memory?.usedJSHeapSize,
        });
      }
      return rows;
    });
    for (const key of ['geometries', 'textures', 'programs'])
      assert.ok(results.cycles.at(-1)[key] <= results.cycles[9][key] + 1, key);
    await sample(page, 'station', 'high', 'after-100', 60);
    await page.close();
  } else if (suite === 'lights') {
    const page = await open('stress', 'high', 1920);
    await page.locator('#options').click();
    for (const n of [1, 2, 4, 8, 16, 32, 16, 8, 4, 2, 1]) {
      await page.locator('#panel input[type=range]').first().fill(String(n));
      await sample(page, 'stress', 'high', 'lights-' + n, 60);
      assert.equal(
        await page.evaluate(() => window.nexus.city.lights.filter((l) => l.visible).length),
        n,
      );
      if (n === 32) await snap(page, 'lights');
    }
    await page.close();
  } else if (suite === 'effects') {
    const page = await open('station');
    for (const id of [
      'ao',
      'bloom',
      'fxaa',
      'ssr',
      'haze',
      'focus',
      'sharpen',
      'grain',
      'vignette',
      'fringe',
      'outline',
      'ldr',
      'indirect',
      'shadow',
      'mirror',
    ]) {
      await page.evaluate((id) => {
        const { pipeline, s, city } = window.nexus;
        s.sun.castShadow = s.renderer.shadowMap.enabled = id !== 'shadow';
        s.sun.shadow.needsUpdate = true;
        city.indirect.light.visible = id !== 'indirect';
        city.mirror.visible = id === 'mirror';
        const standard = ['ldr', 'indirect', 'shadow', 'mirror'].includes(id);
        pipeline.configure({
          effects: standard ? ['ao', 'bloom', 'fxaa'] : [id],
          hdr: id !== 'ldr',
        });
      }, id);
      await sample(page, 'station', 'high', id, 60);
      await snap(page, 'effect-' + id);
    }
    await page.close();
  } else if (suite === 'matrix') {
    for (const [w, q] of [
      [1280, 'potato'],
      [1280, 'low'],
      [1920, 'medium'],
      [1920, 'high'],
      [2560, 'high'],
      [2560, 'ultra'],
      [3840, 'extreme'],
    ]) {
      const page = await open('station', q, w);
      await sample(page, 'station', q, 'preset');
      await page.close();
    }
  } else {
    const all = suite === 'visual';
    for (const view of all
      ? ['station', 'gallery', 'inside', 'night', 'reflection', 'post', 'volume', 'stress']
      : ['station']) {
      const page = await open(view);
      await sample(page, view, 'high', 'preset', all ? 90 : 25);
      await snap(page, view);
      if (view === 'station') {
        await page.locator('#inspect').click();
        await snap(page, 'profiler');
        await page.locator('#inspect').click();
        await recover(page, view);
        await page.locator('#options').click();
        for (const id of [
          'ssr',
          'haze',
          'focus',
          'vignette',
          'sharpen',
          'grain',
          'fringe',
          'outline',
        ])
          await page.locator('#' + id).check();
        await page.locator('#options').click();
        await sample(page, view, 'high', 'combined', 30);
      }
      await page.locator('#compare').click();
      await sample(page, view, 'high', 'direct', all ? 90 : 20);
      await snap(page, view + '-direct');
      if (view === 'gallery') {
        await page.locator('#compare').click();
        await recover(page, view);
      }
      if (view === 'station') {
        await page.evaluate(() =>
          window.nexus.pipeline.configure({ effects: ['ao'], maxBytes: 1 }),
        );
        await sample(page, view, 'high', 'over-budget', 12);
        assert.ok(results.records.at(-1).fallback);
        assert.equal(results.records.at(-1).bytes, 0);
      }
      await page.close();
    }
    const mobile = await open('station', 'medium', 390, 844);
    await snap(mobile, 'mobile');
    await mobile.close();
  }
  assert.deepEqual(results.errors, []);
} finally {
  save();
  await browser?.close();
  await host.close();
}
