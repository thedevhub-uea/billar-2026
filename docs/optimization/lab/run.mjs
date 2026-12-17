import { build } from 'vite';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, relative, sep, dirname } from 'node:path';
import { cpus, totalmem, arch, release, platform } from 'node:os';
import process from 'node:process';
import { Buffer } from 'node:buffer';

const [channel = 'chrome', suite = 'core', width = '1920', reps = '3', frames = '60', warm = '16'] =
  process.argv.slice(2);
const dir = resolve(process.env.AUDIT_OUT || 'docs/optimization/implementation/results/local');
mkdirSync(dir, { recursive: true });
const { chromium, firefox, webkit } = createRequire(import.meta.url)(
  process.env.PW_CORE || '@playwright/test',
);
const settings = {
  channel,
  suite,
  width: +width,
  height: suite === 'history' ? 800 : Math.round((width * 9) / 16),
  reps: +reps,
  frames: +frames,
  warm: +warm,
  raw: process.env.AUDIT_RAW === '1',
};
// Read the audited modules straight from Git without switching the working tree.
const baseline = process.env.AUDIT_BASELINE === '1';
const ref = process.env.AUDIT_REV;
if (ref && !/^[a-f0-9]{7,40}$/.test(ref)) throw Error('Expected Git SHA');
const revision = ref || (baseline ? '29b535cb8225a98cb2c6a08eee8049c49bf6b4d8' : 'HEAD');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const sources = new Set(
  ref ? git('ls-tree', '-r', '--name-only', revision, 'src', 'shared').split('\n') : [],
);
const built = await build({
  plugins:
    baseline || ref
      ? [
          {
            name: 'pocket-audit-reference',
            enforce: 'pre',
            resolveId(source, importer) {
              if (!importer || !source.startsWith('.')) return;
              const file = resolve(dirname(importer), source).split(sep).join('/');
              if (ref) {
                const name = relative(process.cwd(), file)
                  .split(sep)
                  .join('/')
                  .replace(/\.js$/, '');
                for (const suffix of ['', '.ts', '/index.ts'])
                  if (sources.has(name + suffix))
                    return resolve(name + suffix)
                      .split(sep)
                      .join('/');
              }
              if (file.includes('/src/reality/')) return file.endsWith('.ts') ? file : file + '.ts';
            },
            load(id) {
              const path = relative(process.cwd(), id).split(sep).join('/');
              // The harness stays fixed. Older game trees have no lab-only emitters.
              if (
                ref &&
                path === 'src/ignite/view/celebrations.ts' &&
                !['gallery', 'celebration', 'families'].includes(suite)
              )
                return;
              if (
                /^(src|shared)\//.test(path) ||
                (baseline && path.startsWith('docs/optimization/lab/'))
              )
                return git('show', revision + ':' + path);
            },
          },
        ]
      : [],
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  resolve: { alias: { '@shared': resolve('shared') } },
  build: {
    write: false,
    lib: {
      entry: resolve('docs/optimization/lab/instrument.mjs'),
      formats: ['iife'],
      name: 'audit',
    },
    minify: true,
  },
});
const meta = {
  ...settings,
  schema: 2,
  arch: arch(),
  harness: git('rev-parse', 'HEAD').trim(),
  driver: process.env.AUDIT_DRIVER ?? null,
  commit: git('rev-parse', revision).trim(),
  node: process.version,
  os: platform() + ' ' + release(),
  cpu: cpus()[0].model,
  ramBytes: totalmem(),
  headless: !process.env.SHOW_BROWSER,
};
const browser = await ({ firefox, webkit }[channel] ?? chromium).launch({
  headless: meta.headless,
  ...(suite === 'software' ? { args: ['--use-angle=swiftshader'] } : {}),
  ...(['chrome', 'msedge'].includes(channel) ? { channel } : {}),
});
try {
  const page = await browser.newPage({
    viewport: { width: settings.width, height: settings.height },
    deviceScaleFactor: 1,
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || /INVALID|GL_/.test(m.text())) console.error(m.text().slice(0, 500));
  });
  page.on('pageerror', console.error);
  await page.route('**/*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0"><canvas style="width:100vw;height:100vh;display:block"></canvas></body>',
    }),
  );
  await page.goto('http://127.0.0.1/');
  const output = (Array.isArray(built) ? built[0] : built).output;
  await page.addScriptTag({ content: output.find((f) => f.type === 'chunk').code });
  const data = {
    ...meta,
    version: browser.version(),
    capabilities: await page.evaluate(async () => {
      const stamps = [];
      for (let i = 0; i < 32; i++)
        stamps.push(await new Promise((resolve) => requestAnimationFrame(resolve)));
      const intervals = stamps
        .slice(1)
        .map((t, i) => t - stamps[i])
        .sort((a, b) => a - b);
      const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
      return {
        rafMedianMs: intervals[15],
        webgpu: adapter
          ? {
              features: [...adapter.features],
              maxTextureDimension2D: adapter.limits.maxTextureDimension2D,
            }
          : null,
      };
    }),
    ...(await page.evaluate((opts) => window.audit.init(opts), settings)),
    cases: [],
  };
  await page.exposeFunction('saveCheckpoint', (checkpoint) => {
    writeFileSync(
      join(dir, channel + '-checkpoint.json'),
      JSON.stringify({ ...data, checkpoint }) + '\n',
    );
  });
  const save = () =>
    writeFileSync(
      join(dir, [channel, suite, width].join('-') + '.json'),
      JSON.stringify(data, null, 2) + '\n',
    );
  data.rendering = /swiftshader|llvmpipe|software|basic render/i.test(data.renderer)
    ? 'software'
    : data.renderer === 'hidden'
      ? 'unknown'
      : 'hardware';
  console.info(data.version, data.renderer);
  if (process.env.AUDIT_CASES) data.list = process.env.AUDIT_CASES.split(',');
  for (const name of data.list) {
    const watchdog = setTimeout(
      () => browser.close(),
      name === 'endurance' ? (settings.frames + 90) * 1000 : name === 'remount' ? 480000 : 90000,
    );
    let row;
    try {
      row = await page.evaluate((id) => window.audit.run(id), name);
    } finally {
      clearTimeout(watchdog);
    }
    for (const [key, value] of Object.entries(row.images ?? {}))
      writeFileSync(join(dir, key + '.webp'), Buffer.from(value.split(',')[1], 'base64'));
    delete row.images;
    if (suite === 'families') {
      const [, family, n] = name.match(/^([a-z]+)([0-9]+)$/) ?? [];
      if (!family || row.effects?.[family] !== Number(n) || row.error || row.frame[2] > 250)
        throw Error('Effect expired, GL error or unsafe frame time: ' + name);
    }
    data.cases.push(row);
    save();
    console.info(name, row.gpu?.[0], row.cpu?.[0], row.frame?.[0], row.stats?.drawn);
  }
} finally {
  await browser.close();
}
