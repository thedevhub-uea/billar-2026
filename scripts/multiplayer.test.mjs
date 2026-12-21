import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { setTimeout as delay } from 'node:timers/promises';
import { serve } from './multiplayer.mjs';
import { config, privateV4 } from './multiplayer-config.mjs';
import { applyDuelDelta } from '../.ignite/table/duel.js';
import { turnPool } from './ignite-turn-pool.mjs';
import { roomStore } from './ignite-room-store.mjs';

const token = () => randomBytes(32).toString('hex');
const access = token();
const local = config('local', {
  IGNITE_ACCESS_KEY: access,
  IGNITE_PORT: '4290',
  IGNITE_MAX_ROOMS: '1',
});
const create = {
  type: 'create',
  name: 'Eva',
  config: { variant: 'eight', style: 'chaos' },
  access,
};
async function peer(policy = local, opts = {}) {
  const socket = new WebSocket(policy.origin.replace('http', 'ws') + '/sync', {
    origin: policy.origin,
    ...opts,
  });
  const inbox = [];
  socket.on('message', (raw) => inbox.push(JSON.parse(raw.toString())));
  await once(socket, 'open');
  return {
    socket,
    send: (m) => socket.send(JSON.stringify({ v: 1, ...m })),
    async read(type, filter = () => true) {
      for (let i = 0; i < 400; i++) {
        const n = inbox.findIndex((m) => type === m.type && filter(m));
        if (n >= 0) return inbox.splice(n, 1)[0];
        await delay(10);
      }
      throw Error('Missing ' + type);
    },
  };
}
test('recover worker capacity after failure, reject excess and release jobs on stop', async () => {
  const pool = turnPool(new URL('../tests/fixtures/turn-worker.mjs', import.meta.url), 1);
  try {
    await assert.rejects(pool.run(1, 0, 'fail'), /Worker failed/);
    assert.deepEqual(await pool.run(2, 0, 'ok'), { game: 2 });
    const active = assert.rejects(pool.run(3, 0, 'wait'), /Worker failed/);
    await assert.rejects(pool.run(4, 0, 'ok'), /Busy/);
    pool.close();
    await active;
  } finally {
    pool.close();
  }
});
test('refuse a different storage key and discard expired records on restart', () => {
  const directory = mkdtempSync('.ignite/expired-');
  const room = token().slice(0, 12);
  const storage = roomStore(directory, token(), (row) => row);
  const expires = Date.now() + 60000;
  const state = { room, expires, seats: [{ until: expires }, { until: expires }] };
  storage.commit(room, state);
  assert.throws(() => roomStore(directory, token(), (row) => row).load(1));
  assert.deepEqual(storage.load(1), [state]);
  storage.commit(room, { ...state, seats: [{ until: 0 }, { until: expires }] });
  assert.deepEqual(storage.load(1), []);
  storage.commit(room, { ...state, expires: 0 });
  assert.deepEqual(storage.load(1), []);
});
test('reject unsafe profiles before opening a listener', () => {
  for (const patch of [
    { IGNITE_BIND_HOST: '0.0.0.0' },
    { IGNITE_MAX_ROOMS: '129' },
    { IGNITE_ROOM_CAPACITY: '3' },
    { IGNITE_ALLOWED_ORIGINS: '*' },
    { IGNITE_PERSISTENCE_ENABLED: 'true' },
    { IGNITE_PORT: '22' },
    { IGNITE_MAX_CONNECTIONS: '3' },
  ])
    assert.throws(() => config('local', patch));
  assert.throws(() => config('lan', {}));
  assert.throws(() => config('online', {}));
  assert.throws(() =>
    config('online', {
      IGNITE_ALLOW_ONLINE: 'private-test',
      IGNITE_ACCESS_KEY: access,
      IGNITE_PUBLIC_URL: 'http://ignite.test',
    }),
  );
  assert.equal(privateV4('127.0.0.1'), false);
  assert.equal(privateV4('192.0.2.1'), false);
});
async function playClassic(secure, opts, variant, plan) {
  const a = await peer(secure, opts);
  const b = await peer(secure, opts);
  try {
    a.send({ ...create, config: { variant, style: 'classic' }, delta: true });
    const { room, invitation } = await a.read('welcome');
    b.send({ type: 'join', room, invitation, name: 'Noa' });
    await b.read('welcome');
    const seq = [0, 0];
    const both = (type, revision) => {
      for (const [i, client] of [a, b].entries()) client.send({ type, revision, seq: ++seq[i] });
    };
    both('ready', 0);
    let { game, revision } = await a.read('state', (s) => s.start);
    assert.deepEqual((await b.read('state', (s) => s.start)).game, game);
    for (let i = 0; i < 80 && game.phase !== 'game_over'; i++) {
      const { place, shot } = plan(game);
      const index = game.turn === 'player' ? 0 : 1;
      const move = async (data) => {
        [a, b][index].send({ type: 'action', seq: ++seq[index], revision, data });
        const [change, full] = await Promise.all(
          [a, b].map((c) => c.read('state', (s) => s.revision === revision + 1)),
        );
        assert.equal(change.base, revision);
        assert.deepEqual(applyDuelDelta(game, change.delta), full.game);
        game = full.game;
        revision++;
      };
      if (game.ballInHand) await move({ place });
      await move({ shot });
      assert.equal(game.shotCount, i + 1);
      both('settled', revision);
      await a.read('state', (s) => s.revision === revision && !s.busy);
      if (game.phase !== 'game_over') await delay(510);
    }
    assert.equal(game.phase, 'game_over');
    assert.ok(['player', 'cpu'].includes(game.winner));
    console.info('WSS classic', variant, game.shotCount, 'shots');
    a.send({ type: 'leave' });
    assert.equal((await b.read('closed')).forfeit, false);
  } finally {
    a.socket.close();
    b.socket.close();
  }
}
test('loopback TLS with a temporary trusted certificate and enforced Origin', async (t) => {
  const folder = mkdtempSync('.ignite/tls-'),
    cert = join(folder, 'ca.pem'),
    key = join(folder, 'test.pem');
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-keyout',
      key,
      '-out',
      cert,
      '-subj',
      '/CN=ignite.test',
      '-addext',
      'subjectAltName=DNS:ignite.test,IP:10.253.254.1',
    ],
    { stdio: 'ignore' },
  );
  // Synthetic interface only. Never listen on a LAN interface during CI.
  const address = '10.253.254.1';
  const env = {
    IGNITE_ACCESS_KEY: access,
    IGNITE_BIND_HOST: address,
    IGNITE_PUBLIC_URL: 'https://' + address + ':4286',
    IGNITE_TLS_CERT: cert,
    IGNITE_TLS_KEY: key,
  };
  const lan = config('lan', env, { fixture: [{ address, internal: false }] });
  assert.ok(lan.allow(address));
  assert.ok(!lan.allow('192.0.2.1'));
  assert.throws(() => config('lan', env, {}));
  const secure = config('online', {
    IGNITE_ACCESS_KEY: access,
    IGNITE_ALLOW_ONLINE: 'private-test',
    IGNITE_PUBLIC_URL: 'https://ignite.test:4291',
    IGNITE_PORT: '4291',
    IGNITE_TLS_CERT: cert,
    IGNITE_TLS_KEY: key,
  });
  const server = await serve(secure);
  const lookup = (_name, options, resolve) =>
    options.all
      ? resolve(null, [{ address: '127.0.0.1', family: 4 }])
      : resolve(null, '127.0.0.1', 4);
  const opts = { ca: readFileSync(cert), lookup };
  try {
    await assert.rejects(peer(secure, { lookup }));
    await assert.rejects(peer(secure, { ...opts, origin: 'https://different.test' }));
    const p = await peer(secure, opts);
    p.send(create);
    const { seat, room, invitation } = await p.read('welcome');
    assert.equal(seat, 0);
    const q = await peer(secure, opts);
    q.send({ type: 'join', room, invitation, name: 'B' });
    await q.read('welcome');
    const ready = { type: 'ready', seq: 1, revision: 0 };
    p.send(ready);
    q.send(ready);
    let { game, revision } = await p.read('state', (s) => s.start);
    await q.read('state', (s) => s.start);
    const seq = [1, 1];
    for (let i = 0; i < 12; i++) {
      const index = i % 2;
      const move = async (data) => {
        [p, q][index].send({ type: 'action', revision, seq: ++seq[index], data });
        const updates = await Promise.all(
          [p, q].map((c) => c.read('state', (s) => s.revision === revision + 1)),
        );
        assert.deepEqual(updates[0].game, updates[1].game);
        revision++;
        game = updates[0].game;
      };
      if (game.ballInHand) {
        const z = Array.from({ length: 17 }, (_, j) => j * 0.06 - 0.48).find((z) =>
          game.physics.balls.every(
            (b) => !b.id || b.potted || Math.hypot(b.pos.x + 0.7, b.pos.z - z) > 0.058,
          ),
        );
        assert.ok(z !== undefined);
        await move({ place: { x: -0.7, z } });
      }
      await move({ shot: { angle: 0, power: 0.03, spin: { x: 0, y: 0 } } });
      for (const [j, c] of [p, q].entries()) c.send({ type: 'settled', seq: ++seq[j], revision });
      await p.read('state', (s) => s.revision === revision && !s.busy);
      if (i < 11) await delay(510);
    }
    assert.equal(game.phase, 'game_over');
    assert.equal(game.shotCount, 12);
    p.socket.close();
    q.socket.close();
    await build({
      configFile: false,
      publicDir: false,
      resolve: { alias: { '@shared': resolve('shared') } },
      build: { ssr: 'tests/duel-planner.ts', outDir: '.ignite/test-client' },
    });
    const { plan } = await import('../.ignite/test-client/duel-planner.js');
    for (const variant of ['eight', 'nine'])
      await t.test('classic ' + variant + ' with mixed replicas', () =>
        playClassic(secure, opts, variant, plan),
      );
  } finally {
    await server.close();
    unlinkSync(key);
    unlinkSync(cert);
  }
});
test('protect host assets, authorization, payload and bounded traffic', async () => {
  const server = await serve(local);
  try {
    for (const path of ['/debug.html', '/api/', '/admin/', '/package.json'])
      assert.equal((await fetch(local.origin + path)).status, 404);
    const a = await peer();
    a.send({ ...create, access: '' });
    assert.equal((await a.read('error')).code, 'denied');
    const b = await peer();
    b.send({ ...create, winner: 1 });
    assert.equal((await b.read('error')).code, 'invalid');
    const big = await peer();
    big.socket.on('error', () => {});
    const ended = new Promise((resolve) => big.socket.once('close', resolve));
    big.socket.send('x'.repeat(2049));
    await ended;
    const c = await peer();
    c.send(create);
    await c.read('welcome');
    const d = await peer();
    d.send(create);
    assert.equal((await d.read('error')).code, 'capacity');
    const limited = once(c.socket, 'close');
    for (let i = 0; i < 30; i++) c.send({ type: 'ping', time: i });
    await limited;
    assert.equal(server.authority.status.players, 0);
  } finally {
    await server.close();
  }
});
test('two authorized seats, command authority, replay, rotation, atomic recovery and tamper rejection', async () => {
  const dir = mkdtempSync('.ignite/test-rooms-'),
    policy = { ...local, secret: token() };
  let server = await serve(policy, dir);
  const a = await peer();
  a.send(create);
  const { room, ticket, invitation } = await a.read('welcome');
  const join = { type: 'join', room, invitation, name: 'Leo' };
  const resume = { type: 'resume', room, ticket };
  const denied = async (m, code = 'denied') => {
    const p = await peer();
    p.send(m);
    assert.equal((await p.read('error')).code, code);
  };
  const path = joinPath(dir, room);
  try {
    await denied({ ...join, invitation: token() });
    await denied({ ...resume, ticket: token() });
    const b = await peer();
    b.send(join);
    const second = await b.read('welcome');
    await denied(join, 'full');
    const ready = { type: 'ready', seq: 1, revision: 0 };
    a.send(ready);
    b.send(ready);
    await a.read('state', (s) => s.start);
    const place = { type: 'action', seq: 2, revision: 1, data: { place: { x: -0.635, z: 0 } } };
    b.send(place);
    assert.equal((await b.read('error')).code, 'command');
    a.send(place);
    const placed = await a.read('state', (s) => s.revision === 2);
    assert.equal(placed.game.phase, 'aiming');
    a.send(place);
    assert.equal((await a.read('error')).code, 'sequence');
    a.send({ ...place, seq: 3 });
    assert.equal((await a.read('error')).code, 'revision');
    await delay(50);
    const shoot = {
      type: 'action',
      seq: 4,
      revision: 2,
      data: { shot: { angle: 0, power: 0.85, spin: { x: 0, y: 0 } } },
    };
    a.send(shoot);
    a.send({ ...shoot, seq: 5 });
    assert.equal((await a.read('error')).code, 'waiting');
    const resolved = await a.read('state', (s) => s.revision === 3);
    assert.equal(resolved.game.shotCount, 1);
    b.send({ ...shoot, revision: 3, seq: 3 });
    assert.equal((await b.read('error')).code, 'phase');
    const dropped = once(a.socket, 'close');
    const next = await peer();
    next.send(resume);
    const rotated = await next.read('welcome');
    await dropped;
    assert.ok(ticket !== rotated.ticket);
    // The previous ticket only retires once the new one is known to have arrived.
    next.send({ type: 'ping', time: 1 });
    await next.read('pong');
    await denied(resume);
    await denied({ ...resume, room: token().slice(0, 12) }, 'expired');
    const disk = readFileSync(path, 'utf8');
    for (const secret of [ticket, rotated.ticket, second.ticket, invitation, access, policy.secret])
      assert.ok(!disk.includes(secret));
    await server.close();
    server = null;
    writeFileSync(path + '.aborted.tmp', 'partial');
    server = await serve(policy, dir);
    const recovered = await peer();
    recovered.send({ ...resume, ticket: rotated.ticket });
    assert.deepEqual((await recovered.read('state')).game, resolved.game);
    recovered.send({ type: 'ping', time: 1 });
    await recovered.read('pong');
    await denied({ ...resume, ticket: rotated.ticket });
    await server.close();
    server = null;
    const data = JSON.parse(disk);
    data.text += ' ';
    writeFileSync(path, JSON.stringify(data));
    await assert.rejects(serve(policy, dir));
    writeFileSync(path, '{');
    await assert.rejects(serve(policy, dir));
  } finally {
    await server?.close();
  }
});
function joinPath(directory, id) {
  return join(directory, id + '.json');
}
