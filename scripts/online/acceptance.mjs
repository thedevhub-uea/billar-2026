import { createServer, get } from 'node:https';
import { request } from 'node:http';
import { connect } from 'node:net';
import { once } from 'node:events';
import { execFileSync, fork } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import assert from 'node:assert/strict';
import { firefox, expect } from '@playwright/test';
import sirv from 'sirv';
import { fixture } from './fixture.mjs';
import { gamingDouble } from './gaming-double.mjs';
import { testTls, trust } from './test-tls.mjs';
import { root, audit } from './verify.mjs';

audit();
const host = '127.0.0.1',
  port = 4298,
  authority = host + ':' + port,
  origin = 'https://' + authority;
const path = '/projects/games/pocket/',
  url = origin + path,
  club = origin + '/gaming/api/v1/';
const { dir, env, assertion } = fixture(origin);
const tls = testTls(dir);
const settings = { ...env, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot };
const main = join(root, 'service/main.mjs');
const files = sirv(join(root, 'web'));
const browsers = [],
  errors = [],
  games = [];
const evidence = 'output/playwright/publication/';
const report = { protocol: 2, schema: 3, games, errors, upgrades: 0, starts: 0 };
let service;
const gaming = gamingDouble();
const proxy = createServer(tls, (req, res) => {
  if (req.url.startsWith('/gaming/api/v1/')) return void gaming.handle(req, res);
  if (req.headers.host !== authority || req.method !== 'GET' || !req.url.startsWith(path))
    return res.writeHead(404).end();
  req.url = req.url.slice(path.length - 1);
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self'; connect-src 'self' wss://" +
      authority +
      "; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  );
  if (req.url === '/.well-known/gaming.json')
    return res.end(JSON.stringify({ game: 'pocket-chaos', api: club }));
  if (!req.url.startsWith('/online/')) return files(req, res);
  if (!['/online/status', '/online/healthz', '/online/readyz'].includes(req.url))
    return res.writeHead(404).end();
  const bridge = request(
    { host, port: Number(env.IGNITE_PORT), path: req.url, headers: { Host: authority } },
    (response) => {
      res.writeHead(response.statusCode, {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json',
      });
      response.pipe(res);
    },
  );
  bridge.on('error', () => res.writeHead(503).end());
  bridge.end();
});
proxy.on('upgrade', (req, socket, head) => {
  const h = req.headers;
  if (
    h.origin !== origin ||
    h.host !== authority ||
    req.url.split('?')[0] !== path + 'online/sync' ||
    h.upgrade?.toLowerCase() !== 'websocket' ||
    !/^[-A-Za-z0-9+/]{22}==$/.test(h['sec-websocket-key'])
  )
    return socket.destroy();
  const user = gaming.spend(req.url)?.id;
  const upstream = connect(Number(env.IGNITE_PORT), host, () => {
    const fields = [
      'GET /online/sync HTTP/1.1',
      'Host: ' + authority,
      'Origin: ' + origin,
      'X-Forwarded-Proto: https',
      'Connection: Upgrade',
      'Upgrade: websocket',
      'Sec-WebSocket-Version: 13',
      'Sec-WebSocket-Key: ' + h['sec-websocket-key'],
    ];
    if (user) fields.push('X-Game-Identity: ' + assertion(user));
    upstream.write(fields.join('\r\n') + '\r\n\r\n');
    upstream.write(head);
    socket.pipe(upstream).pipe(socket);
    report.upgrades++;
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
  upstream.on('close', () => socket.destroy());
  socket.on('close', () => upstream.destroy());
});
const check = (route, code = 200) =>
  new Promise((resolve, reject) => {
    get(url + 'online/' + route, { ca: tls.ca }, (res) => {
      let result = '';
      res.on('data', (d) => (result += d));
      res.on('end', () => {
        if (res.statusCode !== code) reject(Error('Readiness ' + res.statusCode));
        else resolve(result ? JSON.parse(result) : {});
      });
    }).on('error', reject);
  });
const cli = (...args) =>
  execFileSync(process.execPath, [main, ...args], { env: settings, stdio: 'inherit' });
async function start() {
  service = fork(main, ['start'], { env: settings });
  const success = await Promise.race([
    once(service, 'message'),
    once(service, 'exit').then(() => []),
  ]);
  assert.equal(success[0], 'ready');
  assert.ok((await check('healthz')).alive);
  assert.ok((await check('readyz')).ready);
  report.starts++;
}
async function stop() {
  if (!service?.connected) return;
  const exit = once(service, 'exit');
  service.send('stop');
  assert.equal((await exit)[0], 0);
}
const click = (p, id) => p.locator('#' + id).click({ timeout: 15000 });
const snap = async (p, id) => {
  await p.waitForTimeout(300);
  await p.screenshot({
    path: evidence + id + '.jpg',
    quality: 86,
    caret: 'initial',
    mask: [p.locator('#invitation')],
  });
};
async function browser(label, quality) {
  const profile = trust(firefox, dir, label);
  const context = await firefox.launchPersistentContext(profile, {
    viewport: { width: 1280, height: 800 },
    locale: 'es-ES',
  });
  browsers.push(context);
  const p = context.pages()[0];
  p.setDefaultTimeout(20000);
  await p.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) => {
      console.info('Blocked', e.effectiveDirective, e.blockedURI.split(':')[0], e.lineNumber);
    }),
  );
  p.on('pageerror', () => errors.push('pageerror'));
  p.on('console', (m) => {
    if (m.text().startsWith('Blocked ')) errors.push('policy-violation');
    if (m.type() === 'error' && /Content.Security.Policy/i.test(m.text())) {
      errors.push('CSP');
    }
  });
  p.on('websocket', (ws) => {
    if (ws.url().split('?')[0] !== 'wss://' + authority + path + 'online/sync')
      errors.push('route');
    ws.on('framereceived', ({ payload }) => {
      const message = JSON.parse(String(payload));
      if (message.type === 'error') errors.push(message.code);
    });
  });
  p.on('request', (req) => {
    if (/^https?:/.test(req.url()) && ![url, club].some((base) => req.url().startsWith(base)))
      errors.push('out-of-scope');
  });
  await p.goto(url);
  await p.locator('[name=quality][value=' + quality + ']').check();
  await click(p, 'confirm');
  await p.locator('#online').waitFor();
  await p.waitForFunction(
    async () => (await navigator.serviceWorker.getRegistration())?.scope === location.href,
  );
  return p;
}
async function setup(p, kind) {
  if (kind === 'public') await click(p, 'publicRooms');
  await click(
    p,
    { private: 'createRoom', public: 'createPublic', ranked: 'quick', quick: 'quick' }[kind],
  );
  await p.locator('[name=style][value=chaos]').check();
  await p.locator('[name=variant][value=' + (kind === 'private' ? 'eight' : 'nine') + ']').check();
  if (kind === 'ranked') await p.locator('#ranked').check();
  if (kind === 'quick') await expect(p.locator('#ranked')).toHaveCount(0);
  await click(p, 'hostGame');
}
async function game(a, b, kind) {
  console.info('Starting', kind);
  await setup(a, kind);
  if (kind === 'private') {
    const code = await a.locator('#invitation').textContent();
    await snap(a, 'private');
    await click(b, 'joinRoom');
    await b.locator('#joinCode').fill(code);
    await click(b, 'enterRoom');
  } else if (kind === 'public') {
    await a.locator('#ready').waitFor();
    await click(b, 'publicRooms');
    await b.locator('[data-room]').waitFor();
    await snap(b, 'public');
    await b.locator('[data-room]').click();
  } else {
    await a.locator('#cancelQueue').waitFor();
    await snap(a, 'matchmaking');
    await setup(b, kind);
  }
  await click(b, 'ready');
  await click(a, 'ready');
  for (const p of [a, b])
    await expect(p.locator('#surface')).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
  const measured = [];
  for (let i = 0; i < 12; i++) {
    const [shooter, other] = i % 2 ? [b, a] : [a, b];
    await shooter.locator('#place,#shoot').first().waitFor();
    assert.equal(await other.locator('#place,#shoot').count(), 0);
    if (await shooter.locator('#place').count()) await click(shooter, 'place');
    await shooter.locator('#power').fill(i ? '18' : '85');
    const t = Date.now();
    await click(shooter, 'shoot');
    await Promise.all([a, b].map((p) => p.locator('#skip').waitFor()));
    measured.push(Date.now() - t);
    if (!i) {
      await snap(other, 'shot-' + kind);
      await Promise.all(
        [a, b].map((p) => p.locator('#skip').waitFor({ state: 'hidden', timeout: 30000 })),
      );
    } else await Promise.all([a, b].map((p) => click(p, 'skip')));
    if (i === 2 && kind === 'public') {
      // Terminate only our own isolated test child after the third committed turn.
      await other.locator('#place,#shoot').first().waitFor();
      const upgrades = report.upgrades;
      const exit = once(service, 'exit');
      assert.ok(service.kill('SIGKILL'));
      await exit;
      await check('readyz', 503);
      await start();
      await expect
        .poll(() => report.upgrades, { timeout: 15000 })
        .toBeGreaterThanOrEqual(upgrades + 2);
      await other.locator('#place,#shoot').first().waitFor();
      service.send('sample');
      const [sample] = await once(service, 'message');
      assert.equal(sample.reconnects, 2);
      assert.equal(sample.status.players, 2);
      report.restoredPlayers = sample.reconnects;
      await snap(other, 'restart');
    }
    if (i === 2 && kind === 'private') {
      await other.reload();
      await click(other, 'confirm');
      await click(other, 'online');
      await click(other, 'reconnect');
      await other.locator('#place,#shoot').first().waitFor();
      await snap(other, 'reconnected');
    }
  }
  for (const p of [a, b]) await p.locator('#again').waitFor();
  assert.equal(
    await a.locator('#dialog table').textContent(),
    await b.locator('#dialog table').textContent(),
  );
  await snap(a, 'result-' + kind);
  games.push({ kind, clickToBothMs: measured });
  if (kind === 'quick') {
    await click(a, 'again');
    await click(b, 'again');
    await a.locator('#place').waitFor();
    await snap(a, 'rematch');
    await click(b, 'pause');
    await click(b, 'quit');
    await click(b, 'accept');
    await expect(a.locator('#dialog')).toContainText('Abandono');
    report.rematchForfeit = true;
  }
  await click(a, 'exit');
  for (const p of [a, b]) {
    await p.locator('#online').waitFor();
    await click(p, 'online');
    await p.locator('#history').waitFor();
  }
  console.info('Completed', kind);
}
async function ledger(p, n, ranked) {
  await click(p, 'history');
  await expect(p.locator('.onlineRow')).toHaveCount(n);
  if (ranked) await snap(p, 'history');
  await click(p, 'onlineBack');
  await click(p, 'profile');
  assert.equal(
    await p
      .locator('dd')
      .nth(ranked ? 1 : 0)
      .textContent(),
    String(n),
  );
  if (ranked) await snap(p, 'stats');
  await click(p, 'onlineBack');
  await click(p, 'ranking');
  await expect(p.locator('.onlineRow')).toHaveCount(ranked ? 2 : 0);
  if (ranked) {
    const values = (await p.locator('.onlineRow').allTextContents()).map((s) =>
      Number(s.match(/(\d+) Elo/)[1]),
    );
    assert.equal(values[0] + values[1], 2400);
    if (report.elo) assert.deepEqual(values, report.elo);
    report.elo = values;
    await snap(p, 'ranking');
  }
  await click(p, 'onlineBack');
}
try {
  proxy.listen(port, host);
  await once(proxy, 'listening');
  cli('migrate');
  await start();
  const a = await browser('A', 'Low'),
    b = await browser('B', 'Medium');
  report.browser = await a.evaluate(() => navigator.userAgent.match(/Firefox\/[\d.]+/)?.[0]);
  await snap(a, 'menu');
  await a.setViewportSize({ width: 390, height: 844 });
  await a.locator('#duel').focus();
  await a.keyboard.press('Tab');
  await expect(a.locator('#local')).toBeFocused();
  await a.keyboard.press('Tab');
  await expect(a.locator('#online')).toBeFocused();
  await a.keyboard.press('Enter');
  await a.locator('#guest').waitFor();
  await expect(a.locator('#nickname')).toHaveAccessibleDescription(/90 días/);
  // Keep the focus ring clear of the label at the narrowest tested width.
  await expect(a.locator('#nickname')).toBeFocused();
  assert.ok(
    await a.locator('#nickname').evaluate((input) => {
      const label = document.createRange();
      label.selectNode(input.labels[0].firstChild);
      const style = getComputedStyle(input);
      const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      return input.getBoundingClientRect().top - label.getBoundingClientRect().bottom >= ring;
    }),
  );
  assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await snap(a, 'narrow');
  await click(a, 'cancelRoom');
  await a.setViewportSize({ width: 1280, height: 800 });
  for (const [p, name] of [
    [a, 'Eva'],
    [b, 'Noa'],
  ]) {
    await click(p, 'online');
    await p.locator('#nickname').fill(name);
    await click(p, 'guest');
  }
  await game(a, b, 'private');
  await ledger(a, 1, false);
  await setup(a, 'quick');
  await click(a, 'cancelQueue');
  await a.locator('#quick').waitFor();
  await game(a, b, 'quick');
  for (const p of [a, b]) await ledger(p, 3, false);
  for (const [p, id] of [
    [a, 'eva'],
    [b, 'noa'],
  ]) {
    await click(p, 'logout');
    await click(p, 'online');
    await click(p, 'account');
    gaming.approve(await p.locator('#clubCode').textContent(), { id, name: id });
    await p.locator('#logout').waitFor();
  }
  await game(a, b, 'public');
  await game(a, b, 'ranked');
  await ledger(a, 2, true);
  await ledger(b, 2, true);
  for (const p of [a, b]) await click(p, 'cancelRoom');
  service.send('drain');
  await new Promise((resolve) => setTimeout(resolve, 200));
  await check('readyz', 503);
  await check('healthz');
  await click(a, 'online');
  await expect(a.locator('#roomNotice')).toContainText('mantenimiento');
  await click(a, 'cancelRoom');
  report.maintenance = true;
  await stop();
  const copy = join(dir, 'backup.sqlite');
  cli('backup', copy);
  settings.IGNITE_DATA = join(dir, 'restored');
  mkdirSync(settings.IGNITE_DATA);
  copyFileSync(copy, join(settings.IGNITE_DATA, 'matches.sqlite'));
  cli('verify');
  await start();
  await click(a, 'online');
  await ledger(a, 2, true);
  await click(a, 'cancelRoom');
  await stop();
  await click(a, 'online');
  await a.locator('#retryService').waitFor();
  await click(a, 'cancelRoom');
  for (const [p, id] of [
    [a, 'duel'],
    [b, 'local'],
  ]) {
    await p.context().setOffline(true);
    await p.reload();
    await click(p, 'confirm');
    await click(p, id);
    await click(p, 'play');
    await expect(p.locator('#surface')).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
    await p.locator('#place,#shoot').first().waitFor();
    await snap(p, 'offline-' + id);
  }
  report.offline = true;
  assert.deepEqual(errors, []);
  console.info('HTTPS acceptance passed');
} finally {
  for (const [i, b] of browsers.entries()) {
    if (!report.offline) {
      const p = b.pages()[0];
      console.info(
        'Screen',
        i,
        await p
          .locator('button:visible')
          .evaluateAll((nodes) => nodes.map((n) => n.id).slice(0, 12)),
        errors.slice(-4),
      );
      await snap(p, 'failure-' + i).catch(() => {});
    }
    await b.close();
  }
  proxy.closeAllConnections();
  proxy.close();
  await stop();
  mkdirSync(evidence, { recursive: true });
  writeFileSync(evidence + 'acceptance.json', JSON.stringify(report));
}
