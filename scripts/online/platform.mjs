// The packaged release inside the policy of a project page, with the three browser engines.
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit, expect } from '@playwright/test';
import { platformProxy } from './platform-proxy.mjs';
import { audit, root } from './verify.mjs';

const evidence = 'output/playwright/platform/';
const report = { errors: [], cpu: {}, clickToBothMs: {}, recovered: [], restarts: 0, refused: 0 };
let outage = false;
/** Default target: the packaged process behind a test double of the platform's proxy. */
async function local() {
  audit();
  const host = 'platform.test',
    prefix = '/proyectos/2026-2027/billar/web/',
    port = 4295;
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    IGNITE_ENV: 'test',
    IGNITE_ORIGIN: 'https://' + host,
    IGNITE_STORAGE_KEY: randomBytes(32).toString('hex'),
    PORT: String(port),
    DATA_DIR: mkdtempSync(resolve('.ignite/qa-')),
    BASE_PATH: prefix.slice(0, -1),
  };
  let service;
  async function start() {
    service = fork(join(root, 'service/main.mjs'), ['serve'], { env, silent: true });
    await once(service, 'message');
    for (let ready = false; !ready; await wait(100))
      ready = (await fetch('http://127.0.0.1:' + port + '/online/readyz')).ok;
  }
  async function kill() {
    // The platform removes the container without a grace period.
    const exit = once(service, 'exit');
    service.kill('SIGKILL');
    await exit;
  }
  await start();
  const proxy = await platformProxy({ upstream: port, host, prefix });
  return { url: proxy.url, start, kill, close: () => (proxy.close(), kill()) };
}
mkdirSync(evidence, { recursive: true });
// An isolated copy of the hosting server can take the place of the test double.
const target = process.env.PLATFORM_TARGET
  ? await (await import(pathToFileURL(resolve(process.env.PLATFORM_TARGET)).href)).default()
  : await local();
const click = (p, id) => p.locator('#' + id).click({ timeout: 15000 });
const browsers = [];
async function open(type, quality = 'Low') {
  // Optional installed browser with a real GPU. The bundled build renders in software.
  const channel = type === chromium ? process.argv[2] : undefined;
  const browser = await type.launch({ channel });
  browsers.push(browser);
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    ...target.context,
  });
  page.setDefaultTimeout(20000);
  const name = type.name();
  page.label = name;
  page.on('pageerror', (e) => report.errors.push(name + ' ' + e.message));
  page.on('console', (m) => {
    const text = m.text();
    // WebKit reports the refused status request. The page then asks through its socket.
    if (name === 'webkit' && /online\/status|Content Security Policy|access control/.test(text))
      return;
    // Refused attempts are expected only while the service is deliberately down.
    if (outage && /WebSocket|establish a connection/.test(text)) return void report.refused++;
    // Firefox reports requests that a reload interrupts.
    if (name === 'firefox' && text.includes('Navigated away from page')) return;
    if (m.type() === 'error' || /synchronous shot solver|Worker source/.test(text))
      report.errors.push(name + ' ' + text);
  });
  await page.goto(target.url);
  assert.equal(await page.evaluate(() => origin), 'null');
  await page
    .locator('input[value="' + quality + '"], #quality')
    .first()
    .waitFor();
  await enter(page);
  return page;
}
async function enter(page) {
  await click(page, 'confirm');
  await page.locator('#duel').waitFor();
}
async function offline(page) {
  await click(page, 'duel');
  await click(page, 'play');
  await page.locator('#place,#shoot').first().waitFor();
  // The remaining screens are already in memory, so the network may disappear.
  await page.context().setOffline(true);
  // A potted ball keeps the turn, so play until the CPU has answered.
  const answered = () => page.evaluate(() => performance.getEntriesByName('pocket:cpu').length > 0);
  for (const limit = Date.now() + 45000; !(await answered()); await page.waitForTimeout(100)) {
    assert.ok(Date.now() < limit, 'CPU turn');
    for (const id of ['skip', 'place', 'shoot'])
      if (await page.locator('#' + id + ':visible:enabled').count())
        // Software rendering may need seconds per frame. The button can also vanish with its turn.
        await page
          .locator('#' + id)
          .click({ timeout: 8000 })
          .catch(() => {});
  }
  report.cpu[page.label] = await page.evaluate(
    () => performance.getEntriesByName('pocket:cpu')[0].detail,
  );
  assert.equal(report.cpu[page.label].reason, 'done');
  assert.ok(report.cpu[page.label].simulations > 0);
  await click(page, 'pause');
  await click(page, 'quit');
  await click(page, 'decline');
  await expect(page.locator('#dialog')).toBeVisible();
  await click(page, 'quit');
  // The question fades in. Wait for it, so the capture shows what a player reads.
  await page
    .locator('.ask')
    .evaluate((d) => Promise.all(d.getAnimations().map((motion) => motion.finished)));
  await page.screenshot({
    path: evidence + 'ask-' + page.label + '.jpg',
    quality: 80,
    type: 'jpeg',
  });
  await click(page, 'accept');
  await page.locator('#local').waitFor();
  await page.context().setOffline(false);
}
async function guest(page, name) {
  await click(page, 'online');
  await page.locator('#nickname').fill(name);
  await click(page, 'guest');
  await page.locator('#quick').waitFor();
}
async function reload(page) {
  await page.reload();
  await enter(page);
  await click(page, 'online');
  await click(page, 'reconnect');
  // It may be the rival's turn, so only the restored table and its link are certain.
  await expect(page.locator('#linkState')).toContainText(/Sincroniza/);
  await expect(page.locator('#surface')).toBeVisible();
  report.recovered.push(page.label);
}
const turn = async (pages) => {
  for (;;)
    for (const p of pages)
      if ((await p.locator('#place:enabled,#shoot:enabled').count()) > 0) return p;
      else await p.waitForTimeout(50);
};
async function match(a, b, key) {
  for (const p of [a, b]) await click(p, 'ready');
  for (const p of [a, b]) await p.locator('#status').waitFor();
  const player = await turn([a, b]),
    rival = player === a ? b : a;
  if (await player.locator('#place').count()) await click(player, 'place');
  await expect(player.locator('#shoot')).toBeEnabled();
  const began = performance.now();
  await click(player, 'shoot');
  await Promise.all([a, b].map((p) => p.locator('#skip').waitFor()));
  report.clickToBothMs[key] = Math.round(performance.now() - began);
  return [player, rival];
}
try {
  const pages = await Promise.all([chromium, firefox, webkit].map((type) => open(type)));
  await Promise.all(pages.map(offline));
  const [a, b, c] = pages;
  await Promise.all([guest(a, 'Chrome'), guest(b, 'Fire'), guest(c, 'Safari')]);
  // Private invitation between the two engines with different reload storage.
  await click(a, 'createRoom');
  await click(a, 'hostGame');
  const code = await a.locator('#invitation').textContent();
  await click(a, 'copyInvite');
  await expect(a.locator('#roomNotice')).toContainText('copiada');
  await click(b, 'joinRoom');
  await b.locator('#joinCode').fill(code);
  await click(b, 'enterRoom');
  await match(a, b, 'chromium-firefox');
  await reload(a);
  await reload(b);
  // The container disappears without warning. Both players return to the same revision.
  outage = true;
  await target.kill();
  await expect(a.locator('#linkState')).toContainText('Reconectando');
  await target.start();
  report.restarts++;
  for (const p of [a, b])
    await expect(p.locator('#linkState')).not.toContainText('Reconectando', { timeout: 15000 });
  outage = false;
  await (
    await turn([a, b])
  ).screenshot({ path: evidence + 'match.jpg', quality: 80, type: 'jpeg' });
  await click(b, 'pause');
  await click(b, 'quit');
  await click(b, 'accept');
  await expect(a.locator('#dialog')).toContainText('Abandono');
  await click(a, 'exit');
  // Public matchmaking with the engine that cannot fetch. The outage returned its dashboard to the menu.
  for (const p of [a, c]) await click(p, 'online');
  for (const p of [a, c]) {
    await click(p, 'quick');
    await click(p, 'hostGame');
  }
  for (const p of [a, c]) await p.locator('#ready').waitFor();
  await match(a, c, 'chromium-webkit');
  await reload(c);
  await click(c, 'pause');
  await click(c, 'quit');
  await click(c, 'accept');
  await expect(a.locator('#dialog')).toContainText('Abandono');
  await click(a, 'exit');
  await click(a, 'online');
  await click(a, 'history');
  await expect(a.locator('.onlineRow')).toHaveCount(2);
  assert.deepEqual(report.errors, []);
  writeFileSync(evidence + 'platform.json', JSON.stringify(report, null, 2) + '\n');
  console.info(JSON.stringify(report));
} catch (error) {
  console.error(JSON.stringify(report, null, 1));
  for (const [i, b] of browsers.entries())
    for (const p of b.contexts().flatMap((c) => c.pages())) {
      console.error(
        p.label,
        await p
          .locator('#pocket')
          .innerText()
          .catch(() => ''),
      );
      await p.screenshot({ path: evidence + 'failure-' + i + '.png' }).catch(() => {});
    }
  throw error;
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  await target.close();
}
