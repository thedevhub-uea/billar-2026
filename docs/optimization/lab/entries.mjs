import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { tmpdir, cpus } from 'node:os';
import process from 'node:process';

const { chromium } = createRequire(import.meta.url)(
  process.env.PW_CORE || join(tmpdir(), 'pocket-audit-tools/node_modules/playwright-core'),
);
const channel = process.argv[2] || 'chrome',
  browser = await chromium.launch({ channel });
const root = resolve(process.env.AUDIT_BUILD || 'dist'),
  site = 'http://127.0.0.1/club/pocket-chaos/';
const data = {
  channel,
  version: browser.version(),
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  cpu: cpus()[0].model,
  viewport: { width: 1920, height: 1080 },
  headless: true,
  errors: [],
};
const dir = resolve(process.env.AUDIT_OUT || 'docs/optimization/implementation/results/local');
mkdirSync(dir, { recursive: true });
try {
  const page = await browser.newPage({ viewport: data.viewport, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url()),
      path = resolve(root, url.pathname.slice(new URL(site).pathname.length) || 'index.html');
    if (!url.href.startsWith(site)) return route.fulfill({ status: 404, body: '' });
    if (!path.startsWith(root + sep) || !existsSync(path))
      return route.fulfill({ status: 404, body: '' });
    await route.fulfill({ path });
  });
  data.missing = [];
  page.on('response', (response) => {
    if (response.status() >= 400)
      data.missing.push([response.status(), new URL(response.url()).pathname]);
  });
  data.workers = [];
  page.on('worker', (worker) => data.workers.push(new URL(worker.url()).pathname));
  data.consoleErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') data.consoleErrors.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => data.errors.push(e.message.slice(0, 200)));
  const dimensions = () =>
    page.evaluate(() => {
      const c = document.querySelector('canvas'),
        g = c.getContext('webgl2');
      return [c.clientWidth, c.clientHeight, c.width, c.height, g.isContextLost()];
    });
  const sequence = (n) =>
    page.evaluate(async (n) => {
      const c = document.querySelector('canvas');
      const t = [],
        sizes = [];
      for (let i = 0; i < n; i++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        t.push(performance.now());
        const size = [c.clientWidth, c.clientHeight, c.width, c.height].join('x');
        if (!sizes.length || sizes.at(-1)[1] !== size) sizes.push([i, size]);
      }
      const a = t
        .slice(1)
        .map((v, i) => v - t[i])
        .sort((a, b) => a - b);
      return {
        n,
        sizes,
        span: t.at(-1) - t[0],
        interval: [0.5, 0.95, 0.99].map((p) => a[Math.ceil(a.length * p) - 1]),
      };
    }, n);
  const phase = () =>
    page
      .locator('#state')
      .innerText()
      .then((x) => x.split('\n').slice(0, 4));
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  async function loss() {
    const a = await page.evaluate(async () => {
      const c = document.querySelector('canvas'),
        g = c.getContext('webgl2'),
        ext = g.getExtension('WEBGL_lose_context');
      if (!ext) return false;
      window.testLoss = ext;
      return new Promise((resolve) => {
        c.addEventListener(
          'webglcontextlost',
          () => {
            window.timeAtLoss = window.w?.time;
            resolve(true);
          },
          { once: true },
        );
        ext.loseContext();
      });
    });
    if (a) {
      await page.waitForTimeout(250);
      await page.evaluate(() => window.testLoss.restoreContext());
    }
    return a;
  }
  await page.goto(site);
  await page.locator('#table').waitFor({ state: 'attached' });
  data.menu = await sequence(90);
  data.adapter = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2'),
      info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'hidden';
  });
  await click('New run');
  await click('Start round');
  data.aim = await sequence(90);
  await page.locator('#fibers').check();
  data.zones = await sequence(90);
  await page.keyboard.press('F8');
  data.f8 = !(await page.locator('#fibers').isChecked());
  const cdp = await page.context().newCDPSession(page),
    trace = [];
  cdp.on('Tracing.dataCollected', (e) => {
    for (const t of e.value)
      if (
        t.ph === 'X' &&
        [
          'MinorGC',
          'MajorGC',
          'EventDispatch',
          'FireAnimationFrame',
          'UpdateLayoutTree',
          'Layout',
        ].includes(t.name) &&
        t.dur
      )
        trace.push([t.name, t.ts, t.dur, t.args?.data?.type ?? '']);
  });
  await cdp.send('Tracing.start', {
    categories: 'devtools.timeline,v8',
    transferMode: 'ReportEvents',
  });
  data.shotCallMs = await page
    .getByRole('button', { name: 'Shoot', exact: true })
    .evaluate((el) => {
      const t = performance.now();
      window.clickStart = t;
      el.click();
      return performance.now() - t;
    });
  await page.waitForFunction(() =>
    document.querySelector('#state').textContent.includes('playback'),
  );
  data.playbackObservedMs = await page.evaluate(() => performance.now() - window.clickStart);
  data.playback = await sequence(180);
  await click('Skip');
  data.skipped = await phase();
  const stopped = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  await stopped;
  const start = Math.min(...trace.map((x) => x[1]));
  data.trace = trace
    .filter((x) => x[2] >= 1000 || x[0].includes('GC'))
    .map(([name, t, d, type]) => [name, t - start, d, type]);
  data.lost = await loss();
  await page.waitForTimeout(900);
  data.restored = await dimensions();
  data.state = await phase();
  await page.reload();
  await page.locator('#state').waitFor();
  data.reload = await phase();
  await page.goto(site + 'sandbox.html?test=1');
  await page.waitForFunction(() => window.app?.meter?.frames > 0);
  data.sandbox = await sequence(90);
  data.default = await page.evaluate(() => [
    window.config.profile,
    window.textile.preset,
    window.w.live.length,
    window.view.fibers.stats.drawn,
  ]);
  data.pause = await page.evaluate(async () => {
    const app = window.app;
    if (!window.config.paused) app.pause();
    const t = app.w.time;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const paused = app.w.time;
    app.pause(true);
    const step = app.w.time;
    app.pause();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return [t, paused, step, app.w.time];
  });
  await page.keyboard.press('F8');
  data.safe = await page.evaluate(() => window.textile.mode);
  await page.evaluate(() => {
    window.app.load(9);
    window.app.shoot();
  });
  await page.waitForTimeout(500);
  data.beforeLoss = await page.evaluate(() => window.w.time);
  const nav = page.waitForEvent('load', { timeout: 10000 }).then(
    () => true,
    () => false,
  );
  data.sandboxLoss = await loss();
  data.reloaded = await nav;
  data.atLoss = await page.evaluate(() => window.timeAtLoss);
  data.afterLoss = await page.evaluate(() => [
    window.config?.profile,
    window.textile?.preset,
    window.w?.time,
    !!window.w?.stroke,
  ]);
  data.preserved = await page.evaluate(() => [
    window.w?.time,
    window.config?.paused,
    window.app?.lost,
    window.view?.renderer.getContext().getError(),
  ]);
  data.canvas = await dimensions();
  if (data.workers.length) {
    const { build } = await import('vite');
    const built = await build({
      configFile: false,
      publicDir: false,
      logLevel: 'error',
      resolve: { alias: { '@shared': resolve('shared') } },
      build: {
        write: false,
        lib: {
          entry: resolve('src/adapters/ignite/game-physics.ts'),
          formats: ['iife'],
          name: 'reference',
        },
      },
    });
    await page.addScriptTag({
      content: (Array.isArray(built) ? built[0] : built).output.find((f) => f.type === 'chunk')
        .code,
    });
    data.workerChecks = await page.evaluate(async (path) => {
      const worker = new Worker(path, { type: 'module' });
      const results = [];
      try {
        for (let id = 1; id <= 3; id++) {
          const state = window.reference.gamePhysics.createRack('club', 'duel');
          const shot = {
            angle: 0,
            power: id === 3 ? 0.25 : 0.8,
            spin: id === 2 ? { x: 0.5, y: -0.25 } : { x: 0, y: 0 },
          };
          if (id === 3) state.balls = state.balls.slice(0, 1);
          const expected = window.reference.gamePhysics.simulate(state, shot);
          const start = performance.now();
          const reply = await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(Error('worker timeout')), 5000);
            worker.onmessage = (e) => {
              clearTimeout(timeout);
              resolve(e.data);
            };
            worker.onerror = () => reject(Error('worker failed'));
            worker.postMessage({ id, state, shot });
          });
          const ms = performance.now() - start;
          if (reply.id !== id || JSON.stringify(reply.result) !== JSON.stringify(expected))
            throw Error('worker mismatch');
          results.push({ id, ms, events: expected.events.length, tick: expected.finalState.tick });
        }
        return results;
      } finally {
        worker.terminate();
      }
    }, data.workers[0]);
  }
} finally {
  writeFileSync(join(dir, channel + '-entries.json'), JSON.stringify(data, null, 2) + '\n');
  await browser.close();
}
