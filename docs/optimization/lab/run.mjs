import { build } from 'vite';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cpus, totalmem, tmpdir, release, platform } from 'node:os';
import process from 'node:process';
import { Buffer } from 'node:buffer';

const [channel = 'chrome', suite = 'core', width = '1920', reps = '3', frames = '60', warm = '16'] =
  process.argv.slice(2);
const dir = resolve(process.env.AUDIT_OUT || 'docs/optimization/implementation/results/local');
mkdirSync(dir, { recursive: true });
const { chromium, firefox, webkit } = createRequire(import.meta.url)(
  process.env.PW_CORE || join(tmpdir(), 'pocket-audit-tools/node_modules/playwright-core'),
);
const settings = {
  channel,
  suite,
  width: +width,
  height: suite === 'history' ? 800 : Math.round((width * 9) / 16),
  reps: +reps,
  frames: +frames,
  warm: +warm,
};
const built = await build({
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
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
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
    ...(await page.evaluate((opts) => window.audit.init(opts), settings)),
    cases: [],
  };
  const save = () =>
    writeFileSync(
      join(dir, [channel, suite, width].join('-') + '.json'),
      JSON.stringify(data, null, 2) + '\n',
    );
  console.info(data.version, data.renderer);
  if (process.env.AUDIT_CASES) data.list = process.env.AUDIT_CASES.split(',');
  for (const name of data.list) {
    const watchdog = setTimeout(() => browser.close(), 90000);
    const row = await page.evaluate((id) => window.audit.run(id), name);
    clearTimeout(watchdog);
    for (const [key, value] of Object.entries(row.images ?? {}))
      writeFileSync(join(dir, key + '.webp'), Buffer.from(value.split(',')[1], 'base64'));
    delete row.images;
    data.cases.push(row);
    save();
    console.info(name, row.gpu?.[0], row.cpu?.[0], row.frame?.[0], row.stats?.drawn);
  }
} finally {
  await browser.close();
}
