/**
 * Checks what every screen looks like, not only that it answers clicks.
 * node scripts/visual/run.mjs [--browsers=chromium,firefox,webkit] [--parts=menus,table,…] [--sizes=…]
 *   [--language=en] [--display=Verdana] [--scale=1.2] [--url=…] [--port=4297] [--out=dir] [--shots=problems]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { chromium, firefox, webkit } from '@playwright/test';
import { gamingDouble } from '../online/gaming-double.mjs';
import { localTarget } from '../online/local-target.mjs';
import { inspect } from './geometry.mjs';
import {
  account,
  fallback,
  forfeit,
  menus,
  online,
  outage,
  room,
  sandbox,
  table,
} from './screens.mjs';
import { sizes } from './sizes.mjs';

const option = (name, fallback) =>
  process.argv.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback;
const engines = { chromium, firefox, webkit };
const names = option('browsers', 'chromium,firefox,webkit').split(',');
const parts = option('parts', 'menus,account,table,online,outage,fallback,sandbox').split(',');
const only = option('sizes', '');
const out = option('out', 'output/playwright/visual/');
const url = option('url', ''),
  language = option('language', 'es'),
  // Every screen, or only the wrong ones.
  shots = option('shots', 'all'),
  // Phones and Linux have no Impact. Any other family shows whether the titles still fit.
  display = option('display', ''),
  // The interface scale of the game's own settings goes from 0.9 to 1.2.
  scale = Number(option('scale', '1'));
const gaming = gamingDouble();
const chosen = sizes.filter(([label]) => !only || only.split(',').includes(label));
const target = url
  ? { url, close() {} }
  : await localTarget({ port: Number(option('port', '4297')), gaming });
const report = { checks: 0, problems: {} };

/** One page per density, because it cannot change on an open page. The window size can. */
async function check(browser, engine, density, part) {
  const group = chosen.filter(([, , , d]) => d === density);
  if (!group.length) return;
  const context = await browser.newContext({
    viewport: { width: group[0][1], height: group[0][2] },
    deviceScaleFactor: density,
    reducedMotion: 'reduce',
    locale: 'es-ES',
  });
  if (part === 'fallback')
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === 'webgl2' ? null : original.call(this, kind, ...rest);
      };
    });
  const open = async () => {
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => note(engine, 'page error', '', [e.message]));
    // The styles arrive late on purpose: WebKit does not wait for them to run the game, which measures its title.
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      await new Promise((done) => setTimeout(done, 300));
      await route.fulfill({
        response,
        body: display ? body.replaceAll('Impact,', display + ',') : body,
      });
    });
    await page.goto(target.url);
    if (language === 'en') {
      await page.locator('#language').click();
      await page.locator('html[lang=en]').waitFor({ state: 'attached' });
    }
    if (scale !== 1) await page.addStyleTag({ content: `#pocket { --zoom: ${scale} !important }` });
    return page;
  };
  const page = await open();
  const visit = async (screen) => {
    for (const [label, width, height] of group) {
      await page.setViewportSize({ width, height });
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const found = await page.evaluate(inspect, {});
      report.checks++;
      note(engine, screen, label, found);
      if (shots === 'problems' && !found.length) continue;
      const folder = out + engine + '/' + label + '/';
      mkdirSync(folder, { recursive: true });
      await page.screenshot({
        path: folder + screen + '.png',
        scale: width > 2000 ? 'css' : 'device',
      });
    }
  };
  const enter = async (p) => {
    await p.locator('#confirm').click();
    await p.locator('#duel').waitFor();
  };
  if (part === 'menus') await menus(page, visit);
  else await enter(page);
  if (part === 'table') await table(page, visit, 12);
  if (part === 'fallback') await fallback(page, visit);
  if (part === 'sandbox') await sandbox(page, visit);
  if (part === 'account') await account(page, visit, gaming);
  if (part === 'online' || part === 'outage') {
    const quiet = async () => {},
      show = part === 'online' ? visit : quiet;
    await online(page, show, 'Ana' + Math.round(density * 100));
    const rival = await open();
    await enter(rival);
    await online(rival, quiet, 'Leo' + Math.round(density * 100));
    await rival.locator('#onlineBack').click();
    await room(page, rival, show);
    if (part === 'online') {
      await visit('30-online-table');
      await forfeit(page, rival, visit);
    } else await outage(page, rival, visit, target);
  }
  await context.close();
}
function note(engine, screen, label, found) {
  for (const text of found) {
    const key =
      screen + ' | ' + text.replace(/-?\d+(\.\d+)?(?=px|×)/g, 'N').replace(/×\d+(\.\d+)?/g, '×N');
    const problem = (report.problems[key] ??= { times: 0, where: [], sample: text });
    problem.times++;
    problem.where.push(engine + ' ' + label);
  }
}
// Pages at once. The service admits two rooms, an outage reaches everyone connected to it, and WebKit needs
// some 700 MB for each table. These parts also take one browser after another.
const shared = { online: 2, outage: 1, table: 2, sandbox: 2 };
const densities = [...new Set(chosen.map(([, , , d]) => d))];
const browsers = {};
async function review(engine, part) {
  const queue = [...densities];
  await Promise.all(
    Array.from({ length: shared[part] ?? 4 }, async () => {
      while (queue.length) await check(browsers[engine], engine, queue.shift(), part);
    }),
  );
}
let failed;
try {
  for (const engine of names)
    browsers[engine] = await engines[engine].launch({
      // Headless Chromium on Windows draws WebGL in software unless asked for the graphics card.
      args:
        engine === 'chromium' && process.platform === 'win32'
          ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
          : [],
    });
  for (const part of parts)
    if (shared[part]) for (const engine of names) await review(engine, part);
    else await Promise.all(names.map((engine) => review(engine, part)));
} catch (error) {
  failed = error;
} finally {
  await Promise.all(Object.values(browsers).map((b) => b.close()));
  await target.close();
}
mkdirSync(out, { recursive: true });
writeFileSync(out + option('report', 'visual') + '.json', JSON.stringify(report, null, 1) + '\n');
for (const [key, p] of Object.entries(report.problems).sort((a, b) => b[1].times - a[1].times))
  console.info(
    p.times + '× ' + key + '\n     ' + p.sample + '\n     ' + p.where.slice(0, 6).join(', '),
  );
console.info(
  JSON.stringify({ checks: report.checks, problems: Object.keys(report.problems).length }),
);
if (failed) throw failed;
process.exit(Object.keys(report.problems).length ? 1 : 0);
