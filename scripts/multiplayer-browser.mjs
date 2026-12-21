import { chromium, firefox, webkit, expect } from '@playwright/test';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import { performance } from 'node:perf_hooks';
import { writeFileSync, mkdirSync } from 'node:fs';
const [channel = 'chromium', mode = 'online', variant = 'nine'] = process.argv.slice(2);
const port = 4289;
const server = fork('scripts/online/start.mjs', ['local'], {
  env: { ...process.env, IGNITE_PORT: String(port) },
});
const urls = 'http://127.0.0.1:' + port;
const browsers = [];
const errors = [];
const report = [];
let previews = 0;
let deltas = 0;
async function sampleHost() {
  server.send('sample');
  return (await once(server, 'message'))[0];
}
async function restore(page) {
  await page.reload();
  await click(page, 'confirm');
  await click(page, 'online');
  await click(page, 'reconnect');
}
const root = 'output/playwright/duel-' + channel + '-' + mode + '/';
mkdirSync(root, { recursive: true });
// WebKit's Playwright screenshot command injects a style sheet even with caret: initial.
// Keep CSP enforcement during every gameplay action and use other engines for stills.
const capture = channel !== 'webkit';
if (!capture) console.info('WebKit gameplay with strict CSP, no screenshot injection');
const snap = async (page, name) => {
  if (!capture) return;
  if (['menu', 'results', 'room'].includes(name)) await page.waitForTimeout(500);
  await page.screenshot({
    path: root + name + '.jpg',
    quality: 86,
    caret: 'initial',
    mask: [page.locator('#invitation')],
  });
};
const click = (p, id) => p.locator('#' + id).click({ timeout: 15000 });
async function open(name, quality) {
  const browser = await (
    channel === 'firefox' ? firefox : channel === 'webkit' ? webkit : chromium
  ).launch({ channel: ['firefox', 'webkit'].includes(channel) ? undefined : channel });
  browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      const m = JSON.parse(String(payload));
      if (m.delta) deltas++;
      if (m.type === 'preview') previews++;
      if (m.type === 'error') errors.push(m.code);
      if (m.type === 'error') console.error('Protocol error', m.code);
    }),
  );
  page.on('console', (m) => {
    if (
      m.type() === 'error' &&
      /Content.Security.Policy|Refused to apply a stylesheet/i.test(m.text())
    )
      errors.push('CSP');
  });
  await page.goto(urls);
  await page.locator('[name=quality][value=' + quality + ']').check();
  await click(page, 'confirm');
  await page.locator('#online').waitFor();
  if (name === 'Eva') await snap(page, 'menu');
  await click(page, mode);
  await page.locator('#nickname').fill(name);
  await click(page, 'guest');
  return page;
}
try {
  await Promise.race([
    once(server, 'message'),
    once(server, 'exit').then(() => {
      throw Error('Host failed');
    }),
  ]);
  const a = await open('Eva', 'Low'),
    b = await open('Noa', 'Medium');
  await click(a, 'createRoom');
  await a.locator('[name=style][value=chaos]').check();
  await a.locator('[name=variant][value=' + variant + ']').check();
  await snap(a, 'setup');
  await click(a, 'hostGame');
  const first = await a.locator('#invitation').textContent();
  await restore(a);
  const invitation = await a.locator('#invitation').textContent();
  expect(first !== invitation).toBe(true);
  await snap(a, 'room');
  await click(b, 'joinRoom');
  await b.locator('#joinCode').fill(invitation);
  await click(b, 'enterRoom');
  await click(b, 'ready');
  await click(a, 'ready');
  await Promise.all(
    [a, b].map((p) =>
      expect(p.locator('#surface')).toHaveAttribute('data-ready', 'true', { timeout: 30000 }),
    ),
  );
  await snap(a, 'break');
  const startHost = await sampleHost();
  const frames = [];
  await Promise.all(
    [a, b].map((p) =>
      p.evaluate(() => {
        const start = performance.now();
        const times = [];
        window.duelFrameStats = () => ({ start, times, heap: performance.memory?.usedJSHeapSize });
        const record = (t) => {
          if (times.length >= 18000) return;
          times.push(t);
          requestAnimationFrame(record);
        };
        requestAnimationFrame(record);
      }),
    ),
  );
  console.info('Two seats', channel, browsers[0].version(), mode, variant);
  for (let i = 0; i < 12; i++) {
    const [shooter, other] = i % 2 ? [b, a] : [a, b];
    await shooter.locator('#place,#shoot').first().waitFor({ timeout: 20000 });
    expect(await other.locator('#place,#shoot').count()).toBe(0);
    if (await shooter.locator('#place').count()) await click(shooter, 'place');
    await shooter.locator('#power').fill(i ? '18' : '85');
    if (!i) await expect.poll(() => previews).toBeGreaterThan(0);
    const start = performance.now();
    await click(shooter, 'shoot');
    console.info('shot', i + 1);
    await Promise.all([shooter, other].map((p) => p.locator('#skip').waitFor({ timeout: 15000 })));
    report.push(Math.round(performance.now() - start));
    if (!i) {
      await other.locator('#camera').selectOption('0');
      await other.waitForTimeout(550);
      await snap(other, 'shot');
      await other.locator('#skip').waitFor({ state: 'hidden', timeout: 30000 });
    } else if (i === 4) {
      await restore(other);
      await other.locator('#place,#shoot').first().waitFor();
      await expect(other.locator('#skip')).toHaveCount(0);
    } else await Promise.all([shooter, other].map((p) => click(p, 'skip')));
    if (i === 2) {
      // Capture both renderers before either document is replaced by recovery.
      frames.push(
        ...(await Promise.all([a, b].map((p) => p.evaluate(() => window.duelFrameStats())))),
      );
      await restore(other);
      await other.locator('#place,#shoot').first().waitFor();
      await snap(other, 'restored');
    }
  }
  for (const p of [a, b]) await expect(p.locator('#again')).toBeVisible();
  const endHost = await sampleHost();
  expect(deltas).toBeGreaterThanOrEqual(24);
  writeFileSync(
    root + 'metrics.json',
    JSON.stringify({ channel, mode, variant, capture, deltas, startHost, endHost, frames, report }),
  );
  expect(await a.locator('#dialog table').textContent()).toEqual(
    await b.locator('#dialog table').textContent(),
  );
  expect(await a.locator('#heading').textContent()).toEqual(
    await b.locator('#heading').textContent(),
  );
  await restore(b);
  await expect(b.locator('#again')).toBeVisible();
  expect(await a.locator('#dialog table').textContent()).toEqual(
    await b.locator('#dialog table').textContent(),
  );
  await snap(a, 'results');
  await click(a, 'again');
  await click(b, 'again');
  await a.locator('#place').waitFor();
  await snap(a, 'rematch');
  b.once('dialog', (d) => d.accept());
  await click(b, 'pause');
  await click(b, 'quit');
  await expect(a.locator('#dialog')).toContainText('Abandono');
  await click(a, 'exit');
  await expect(a.locator('#online')).toBeVisible();
  expect(errors).toEqual([]);
  console.info(JSON.stringify({ channel, mode, variant, clickToBothPlaybackMs: report }));
} finally {
  for (const browser of browsers) await browser.close();
  if (server.connected) {
    server.send('stop');
    await once(server, 'exit');
  }
}
