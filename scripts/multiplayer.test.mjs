import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { serve } from './multiplayer.mjs';
import { config, privateV4 } from './multiplayer-config.mjs';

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
test('loopback TLS with a temporary trusted certificate and enforced Origin', async () => {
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
      'subjectAltName=DNS:ignite.test',
    ],
    { stdio: 'ignore' },
  );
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
    assert.equal((await p.read('welcome')).seat, 0);
    p.socket.close();
  } finally {
    await server.close();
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
