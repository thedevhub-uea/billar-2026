// The packaged release exactly as the platform starts it: one process, PORT and DATA_DIR.
import { test as define } from 'node:test';
import assert from 'node:assert/strict';
import { fork, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { Buffer } from 'node:buffer';
import { once } from 'node:events';
import { generateKeyPairSync, randomBytes, sign as signature } from 'node:crypto';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { request } from 'node:http';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import { WebSocket } from 'ws';
import { root } from './verify.mjs';
import { clientAddress } from './address.mjs';
import { age, rotate } from './backup.mjs';
import { host } from '../ignite-host.mjs';

const test = (name, run) => define(name, { timeout: 25000 }, run);
const site = 'platform.test';
const proxied = { host: site, 'x-forwarded-for': '203.0.113.9', 'x-forwarded-proto': 'https' };
let port = 4330;
function launch(t, { base = root, dir = mkdtempSync(resolve('.ignite/qa-')), ...extra } = {}) {
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    IGNITE_ENV: 'test',
    IGNITE_ORIGIN: 'https://' + site,
    IGNITE_STORAGE_KEY: randomBytes(32).toString('hex'),
    DATA_DIR: dir,
    PORT: String(++port),
    ...extra,
  };
  const main = join(base, 'service/main.mjs');
  const app = { dir, env, log: '' };
  app.start = async () => {
    app.child = fork(main, ['serve'], { env, silent: true });
    app.child.stdout.on('data', (d) => (app.log += d));
    app.child.stderr.on('data', (d) => (app.log += d));
    const [first] = await Promise.race([once(app.child, 'message'), once(app.child, 'exit')]);
    return first === 'ready';
  };
  app.ready = async () => {
    assert.ok(await app.start());
    for (let i = 0; (await app.get('/online/readyz', {})).code !== 200; i++) {
      assert.ok(i < 150, app.log);
      await delay(100);
    }
    return true;
  };
  app.kill = async () => {
    if (app.child.exitCode !== null || app.child.signalCode) return;
    const exit = once(app.child, 'exit');
    app.child.kill('SIGKILL');
    await exit;
  };
  app.cli = (...args) => spawnSync(process.execPath, [main, ...args], { env, encoding: 'utf8' });
  app.get = (path, headers = proxied, method = 'GET') =>
    new Promise((done, fail) => {
      request({ host: '127.0.0.1', port: env.PORT, path, headers, method }, (res) => {
        const parts = [];
        res.on('data', (d) => parts.push(d));
        res.on('end', () => {
          const body = Buffer.concat(parts);
          done({ code: res.statusCode, headers: res.headers, body, json: () => JSON.parse(body) });
        });
      })
        .on('error', fail)
        .end();
    });
  app.socket = (headers = {}, origin = 'null') =>
    new Promise((done, fail) => {
      const ws = new WebSocket('ws://127.0.0.1:' + env.PORT + '/online/sync', {
        origin,
        headers: { ...proxied, ...headers },
      });
      const inbox = [];
      ws.on('message', (d) => inbox.push(JSON.parse(d)));
      ws.on('open', () =>
        done({
          ws,
          send: (m) => ws.send(JSON.stringify({ v: 1, ...m })),
          async read(type) {
            for (let i = 0; i < 300; i++) {
              const found = inbox.find((m) => m.type === type);
              if (found) return found;
              await delay(10);
            }
            throw Error('Missing ' + type);
          },
        }),
      );
      ws.on('error', fail);
    });
  t.after(app.kill);
  return app;
}
const guest = (name) => ({ type: 'login', protocol: 2, identity: { kind: 'guest', name } });

test('publishes only the manifest, with validators, compression and safe caching', async (t) => {
  const app = launch(t);
  assert.ok(await app.ready());
  const release = JSON.parse(readFileSync(join(root, 'release.json'), 'utf8'));
  for (const name of Object.keys(release.files).filter((f) => f.startsWith('web/'))) {
    const reply = await app.get(name.slice(3));
    assert.equal(reply.code, 200, name);
    assert.deepEqual(reply.body, readFileSync(join(root, name)), name);
    assert.equal(/immutable/.test(reply.headers['cache-control']), /assets|workbox-/.test(name));
    // The platform sends its own value. A second one would block every sandboxed module.
    assert.equal(reply.headers['cross-origin-resource-policy'], undefined);
  }
  const page = await app.get('/?sandbox', { ...proxied, 'accept-encoding': 'gzip, br' });
  assert.equal(page.headers['content-encoding'], 'gzip');
  assert.deepEqual(gunzipSync(page.body), readFileSync(join(root, 'web/index.html')));
  assert.equal(
    (await app.get('/', { ...proxied, 'if-none-match': 'W/' + page.headers.etag })).code,
    304,
  );
  assert.equal((await app.get('/', proxied, 'HEAD')).body.length, 0);
  for (const path of [
    '/service/main.mjs',
    '/service.env.txt',
    '/release.json',
    '/../service/main.mjs',
    '/%2e%2e/release.json',
    '/assets/',
    '/online/healthz',
    '/online/readyz',
    '/online/metrics',
  ])
    assert.equal((await app.get(path)).code, 404, path);
  assert.equal((await app.get('/', proxied, 'POST')).code, 405);
  // The machine that runs the container still has its probes.
  assert.ok((await app.get('/online/healthz', {})).json().alive);
  assert.ok((await app.get('/online/readyz', {})).json().ready);
});
test('accepts sandboxed sockets and rejects other sites, hosts and plain transport', async (t) => {
  const app = launch(t);
  assert.ok(await app.ready());
  const ask = await app.socket();
  ask.send({ type: 'status' });
  const info = await ask.read('service');
  assert.deepEqual([info.version, info.ready, info.guests, info.account], [2, true, true, false]);
  if (ask.ws.readyState !== WebSocket.CLOSED) await once(ask.ws, 'close');
  for (const [headers, origin] of [
    [{}, 'https://evil.test'],
    [{ host: 'evil.test' }, 'null'],
    [{ 'x-forwarded-proto': 'http' }, 'null'],
  ])
    await assert.rejects(app.socket(headers, origin));
  const own = await app.socket({}, 'https://' + site);
  own.send(guest('Ana'));
  assert.ok((await own.read('authenticated')).session);
  own.ws.close();
});
test('accepts the accounts of the platform without more settings', async (t) => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const dir = mkdtempSync(resolve('.ignite/qa-'));
  const file = join(dir, 'identity.pem');
  writeFileSync(file, publicKey.export({ type: 'spki', format: 'pem' }));
  const app = launch(t, {
    dir,
    DEVHUB_GAMING_PUBLIC_KEY: file,
    DEVHUB_GAMING_ISSUER: 'https://' + site + '/gaming',
    DEVHUB_GAMING_GAME: 'pocket-chaos',
  });
  assert.ok(await app.ready());
  assert.equal((await app.get('/online/status')).json().account, true);
  const sign = (fields = {}) => {
    const iat = Date.now();
    const claims = {
      iss: 'https://' + site + '/gaming',
      aud: 'pocket-chaos',
      sub: 'player-1',
      jti: randomBytes(32).toString('hex'),
      iat,
      exp: iat + 45000,
      ...fields,
    };
    const data = Buffer.from(JSON.stringify(claims));
    return (
      data.toString('base64url') + '.' + signature(null, data, privateKey).toString('base64url')
    );
  };
  const enter = async (identity) => {
    const c = await app.socket({ 'x-game-identity': identity });
    c.send({ type: 'login', protocol: 2, identity: { kind: 'account' } });
    return c;
  };
  const proof = sign();
  assert.equal((await (await enter(proof)).read('authenticated')).account, true);
  // Used twice, issued for the test copy of the game, or made up by a page.
  for (const bad of [proof, sign({ aud: 'pocket-chaos-test' }), 'a.b'])
    assert.equal((await (await enter(bad)).read('error')).code, 'denied');
});
test('one address cannot hold every connection', async (t) => {
  const app = launch(t);
  assert.ok(await app.ready());
  const open = [];
  for (let i = 0; i < 8; i++) {
    const c = await app.socket();
    c.send(guest('N' + i));
    await c.read('authenticated');
    open.push(c);
  }
  await assert.rejects(app.socket());
  const other = await app.socket({ 'x-forwarded-for': '203.0.113.9, 198.51.100.4' });
  other.send(guest('Otra'));
  await other.read('authenticated');
  for (const c of [...open, other]) c.ws.close();
});
test('offline games stay published when the online settings are missing or wrong', async (t) => {
  for (const extra of [
    { IGNITE_STORAGE_KEY: '' },
    { IGNITE_ORIGIN: 'http://platform.test' },
    { IGNITE_MAX_ROOMS: '50' },
  ]) {
    const app = launch(t, extra);
    assert.ok(await app.start());
    assert.equal((await app.get('/')).code, 200);
    const status = (await app.get('/online/status')).json();
    assert.deepEqual([status.ready, status.maintenance], [false, true]);
    assert.match(app.log, /online-disabled/);
    await assert.rejects(app.socket());
    await app.kill();
  }
});
test('a storage failure keeps the site published and the service returns by itself', async (t) => {
  const app = launch(t);
  mkdirSync(join(app.dir, 'online'), { recursive: true });
  const file = join(app.dir, 'online/matches.sqlite');
  const holder = new DatabaseSync(file);
  holder.exec('BEGIN EXCLUSIVE');
  assert.ok(await app.start());
  assert.equal((await app.get('/')).code, 200);
  while (!/online-unavailable/.test(app.log)) await delay(50);
  assert.equal((await app.get('/online/readyz', {})).code, 503);
  holder.exec('ROLLBACK');
  holder.close();
  for (let i = 0; (await app.get('/online/readyz', {})).code !== 200; i++) {
    assert.ok(i < 120, app.log);
    await delay(100);
  }
  assert.match(app.log, /online-ready/);
});
test('refuses to start from a modified release', async (t) => {
  const base = join(mkdtempSync(resolve('.ignite/qa-')), 'release');
  cpSync(root, base, { recursive: true });
  appendFileSync(join(base, 'web/index.html'), '<!-- changed -->');
  const app = launch(t, { base });
  assert.equal(await app.start(), false);
  assert.notEqual(app.child.exitCode, 0);
  assert.match(app.log, /does not match its manifest: web\/index\.html/);
});
test('copies its data, survives a kill and restores a verified copy', async (t) => {
  const app = launch(t);
  assert.ok(await app.ready());
  const a = await app.socket();
  a.send(guest('Ana'));
  const { session } = await a.read('authenticated');
  const copies = join(app.dir, 'online/backups');
  for (
    let i = 0;
    !existsSync(copies) || !readdirSync(copies).some((f) => /\.sqlite$/.test(f));
    i++
  ) {
    assert.ok(i < 100, app.log);
    await delay(100);
  }
  const [copy] = readdirSync(copies);
  // A running service owns its storage, so administration has to wait.
  const early = app.cli('restore', join(copies, copy));
  assert.notEqual(early.status, 0);
  assert.match(early.stderr.toString(), /Stop the service first/);
  await app.kill();
  assert.equal(app.cli('verify').status, 0);
  assert.match(app.cli('restore', join(copies, 'missing.sqlite')).stderr.toString(), /not found/);
  const broken = join(app.dir, 'broken.sqlite');
  writeFileSync(broken, 'not a database');
  assert.notEqual(app.cli('restore', broken).status, 0);
  assert.equal(app.cli('verify').status, 0);
  const restored = app.cli('restore', join(copies, copy));
  assert.equal(restored.status, 0, restored.stderr);
  assert.ok(readdirSync(join(app.dir, 'online')).some((f) => f.includes('.replaced-')));
  assert.ok(await app.ready());
  const back = await app.socket();
  back.send({ type: 'login', protocol: 2, identity: { kind: 'resume', session } });
  assert.equal((await back.read('authenticated')).account, false);
  back.ws.close();
});
test('keeps seven daily copies and copies older schemas before changing them', async (t) => {
  const dir = mkdtempSync(resolve('.ignite/qa-'));
  const source = new DatabaseSync(join(dir, 'source.sqlite'));
  source.exec('CREATE TABLE x(y)');
  source.close();
  const store = { backup: (to) => cpSync(join(dir, 'source.sqlite'), to) };
  const target = join(dir, 'copies'),
    day = 86400000,
    now = Date.UTC(2026, 11, 21);
  assert.equal(age(target, now), Infinity);
  for (let i = 0; i < 9; i++) await rotate(store, target, now + i * day);
  assert.equal(readdirSync(target).length, 7);
  assert.equal(age(target, now + 9 * day), day);

  const app = launch(t);
  mkdirSync(join(app.dir, 'online'));
  const old = new DatabaseSync(join(app.dir, 'online/matches.sqlite'));
  old.exec(readFileSync(new URL('./001.sql', import.meta.url), 'utf8'));
  old.close();
  assert.ok(await app.ready());
  assert.ok((await app.get('/online/readyz', {})).json().ready);
  assert.ok(readdirSync(join(app.dir, 'online/backups')).some((f) => f.startsWith('schema-1-')));
});
test('identifies clients by the hop the proxy wrote and groups IPv6 networks', () => {
  const of = (forwarded) =>
    clientAddress({ headers: { 'x-forwarded-for': forwarded }, socket: { remoteAddress: 'x' } });
  assert.equal(of('1.2.3.4, 203.0.113.9'), '203.0.113.9');
  assert.equal(of(undefined), 'x');
  assert.equal(of('2001:db8:1:2:aaaa::1'), of('2001:0db8:1:2::ffff'));
  assert.notEqual(of('2001:db8:1:2::1'), of('2001:db8:1:3::1'));
  assert.equal(of('::ffff:203.0.113.9'), '::ffff:203.0.113.9');
});
test('a silent page stays connected while its browser answers, and spaced mistakes are forgiven', async () => {
  const sessions = {
    status: {},
    receive: (_, text) => text !== 'bad',
    disconnect() {},
    step() {},
    dispose() {},
  };
  const server = await host({ sessions, silence: 600 });
  try {
    const open = async (options) => {
      const ws = new WebSocket('ws://' + server.address + '/sync', {
        origin: 'http://' + server.address,
        ...options,
      });
      await once(ws, 'open');
      ws.send('hello');
      return ws;
    };
    const [tab, dead] = await Promise.all([open(), open({ autoPong: false })]);
    for (let i = 0; i < 12; i++) {
      tab.send('bad');
      tab.send('hello');
      await delay(150);
    }
    assert.equal(tab.readyState, WebSocket.OPEN);
    assert.equal(dead.readyState, WebSocket.CLOSED);
    await delay(1300);
    assert.equal(tab.readyState, WebSocket.OPEN);
    for (let i = 0; i < 6; i++) tab.send('bad');
    if (tab.readyState !== WebSocket.CLOSED) await once(tab, 'close');
  } finally {
    await server.close();
  }
});
test('keeps playing and stays quiet while copies cannot be written', async (t) => {
  const app = launch(t);
  mkdirSync(join(app.dir, 'online'), { recursive: true });
  writeFileSync(join(app.dir, 'online/backups'), 'not a folder');
  assert.ok(await app.ready());
  await delay(4000);
  assert.equal(app.child.exitCode, null);
  assert.equal(app.log.match(/backup-failed/g)?.length, 1);
  assert.equal((await app.get('/online/readyz', {})).code, 200);
});
test('names a missing release file and a missing data directory', async (t) => {
  const base = join(mkdtempSync(resolve('.ignite/qa-')), 'release');
  cpSync(root, base, { recursive: true });
  rmSync(join(base, 'web/index.html'));
  const app = launch(t, { base });
  assert.equal(await app.start(), false);
  assert.match(app.log, /Release file is missing: web\/index\.html/);
  const homeless = launch(t, { DATA_DIR: '' });
  assert.equal(await homeless.start(), false);
  assert.match(homeless.log, /DATA_DIR/);
});
