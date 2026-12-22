import { fork, execFileSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { once } from 'node:events';
import process from 'node:process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { WebSocket } from 'ws';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { applyDuelDelta, duelDelta } from '../.ignite/table/duel.js';
const mode = process.argv[4] ?? 'full';
if (!['full', 'delta', 'mixed'].includes(mode)) throw Error('Mode');
const duration = Number(process.argv[2] ?? 0);
const rooms = Number(process.argv[3] ?? 2);
if (!Number.isInteger(duration) || duration < 0 || duration > 3600 || ![1, 2].includes(rooms))
  throw Error('Bounds');
const club = process.argv[5] === 'club';
const port = duration ? (club ? 4294 : 4292) : 4293;
const origin = 'http://127.0.0.1:' + port;
const test = club
  ? {
      IGNITE_STORAGE_KEY: randomBytes(32).toString('hex'),
      IGNITE_ORIGIN: 'https://game.test',
      IGNITE_ENV: 'test',
      IGNITE_DATA: mkdtempSync(resolve('.ignite/load-')),
    }
  : {};
const launch = () =>
  fork(
    club ? (process.argv[6] ?? '.ignite/release/service/main.mjs') : 'scripts/multiplayer.mjs',
    [club ? 'start' : 'local'],
    {
      env: {
        ...test,
        IGNITE_PORT: String(port),
        IGNITE_LOG_LEVEL: 'error',
        SystemRoot: process.env.SystemRoot,
        PATH: process.env.PATH,
      },
    },
  );
if (club)
  execFileSync(
    process.execPath,
    [process.argv[6] ?? '.ignite/release/service/main.mjs', 'migrate'],
    { env: { ...test, SystemRoot: process.env.SystemRoot, PATH: process.env.PATH } },
  );
let server = launch();
const ready = () =>
  Promise.race([
    once(server, 'message'),
    once(server, 'exit').then(() => {
      throw Error('Host failed');
    }),
  ]);
const now = () => Math.round(performance.now());
const rows = [],
  windows = [];
let start;
async function sample() {
  server.send('sample');
  const [host] = await once(server, 'message');
  windows.push({
    elapsed: now() - start,
    host,
    clients: { cpu: process.cpuUsage(), rss: process.memoryUsage().rss },
    matches: rows.length,
  });
  writeFileSync(
    (club ? '.ignite/service-v2-' : '.ignite/duel-') +
      duration +
      (mode === 'full' ? '' : '-' + mode) +
      '.json',
    JSON.stringify({ duration, rooms, mode, rows, windows }),
  );
  console.info(
    'elapsed',
    Math.round((now() - start) / 1000),
    'games',
    rows.length,
    'server RSS MiB',
    Math.round(host.rss / 1048576),
  );
  if (host.rss > 1024 * 1024 * 1024) throw Error('Memory stop');
}
async function connect(delay) {
  const socket = club
    ? new WebSocket(origin.replace('http', 'ws') + '/online/sync', {
        origin: test.IGNITE_ORIGIN,
        headers: { Host: 'game.test', 'X-Forwarded-Proto': 'https' },
      })
    : new WebSocket(origin.replace('http', 'ws') + '/sync', { origin });
  const queue = [];
  let sequence = 0;
  socket.on('message', (raw) =>
    setTimeout(() => queue.push(JSON.parse(raw.toString())), delay(raw.length)),
  );
  await once(socket, 'open');
  return {
    socket,
    async send(type, data = {}) {
      const numbered = ['action', 'settled', 'ready', 'again'].includes(type);
      await wait(delay(0));
      socket.send(JSON.stringify({ v: 1, type, ...data, seq: numbered ? ++sequence : undefined }));
    },
    async read(type, filter = () => true) {
      for (let i = 0; i < 2000; i++) {
        const index = queue.findIndex((m) => m.type === 'error' || (m.type === type && filter(m)));
        if (index >= 0) {
          const m = queue.splice(index, 1)[0];
          if (m.type === 'error') throw Error(m.code);
          return m;
        }
        await wait(5);
      }
      throw Error('Missing ' + type);
    },
  };
}
async function match(index, rtt, adverse) {
  const delay = (bytes) => rtt / 2 + (adverse ? Math.round(Math.random() * 18 + bytes / 64) : 0);
  const a = await connect(delay);
  const variant = index % 2 ? 'nine' : 'eight';
  const delta = mode === 'delta' || undefined;
  const login = async (peer, identity, delta) => {
    await peer.send('login', { protocol: 2, identity, delta: !!delta });
    return (await peer.read('authenticated')).session;
  };
  let b, room, ticket, session;
  if (club) {
    const config = { variant, style: 'chaos', category: 'quick' };
    await login(a, { kind: 'guest', name: 'A' }, mode !== 'full');
    await a.send('open', { config });
    await a.read('searching');
    b = await connect(delay);
    session = await login(b, { kind: 'guest', name: 'B' }, delta);
    await b.send('open', { config });
    room = (await a.read('welcome')).room;
  } else {
    await a.send('create', {
      access: '',
      config: { variant, style: 'chaos' },
      name: 'A',
      delta: mode !== 'full' || undefined,
    });
    const created = await a.read('welcome');
    room = created.room;
    const invitation = created.invitation;
    b = await connect(delay);
    await b.send('join', { room, invitation, name: 'B', delta });
  }
  ticket = (await b.read('welcome')).ticket;
  await a.read('state', (s) => !s.waiting);
  await a.send('ready', { revision: 0 });
  await b.send('ready', { revision: 0 });
  let { game, revision } = await a.read('state', (s) => s.start);
  await b.read('state', (s) => s.start);
  const row = {
    variant,
    rtt,
    adverse,
    shots: [],
    reconnects: 0,
    deltaBytes: 0,
    previousBytes: 0,
    equivalentFullBytes: 0,
  };
  for (let i = 0; i < 12; i++) {
    const p = game.turn === 'player' ? a : b;
    const ping = Date.now();
    await p.send('ping', { time: ping });
    const pong = await p.read('pong');
    const measured = Date.now() - pong.time;
    const action = async (data) => {
      const begin = now();
      await p.send('action', { revision, data });
      const pair = await Promise.all(
        [a, b].map((peer) => peer.read('state', (m) => m.revision === revision + 1)),
      );
      for (const [k, frame] of pair.entries()) {
        if (mode === 'delta' || (mode === 'mixed' && !k)) {
          assert.equal(frame.base, revision);
          assert.equal(frame.game, undefined);
          row.deltaBytes += Buffer.byteLength(JSON.stringify(frame));
          frame.game = applyDuelDelta(game, frame.delta);
          row.previousBytes += Buffer.byteLength(
            JSON.stringify({ ...frame, game: undefined, delta: duelDelta(game, frame.game) }),
          );
          row.equivalentFullBytes += Buffer.byteLength(
            JSON.stringify({ ...frame, base: undefined, delta: undefined }),
          );
        } else assert.ok(frame.game);
      }
      assert.deepEqual(pair[0].game, pair[1].game);
      game = pair[0].game;
      revision++;
      return now() - begin;
    };
    if (game.ballInHand) {
      let place;
      for (let j = 0; j < 20; j++) {
        const z = j === 0 ? 0 : Math.ceil(j / 2) * 0.05 * (j % 2 ? 1 : -1);
        if (
          game.physics.balls.every(
            (q) => !q.id || q.potted || Math.hypot(q.pos.x + 0.635, q.pos.z - z) > 0.058,
          )
        ) {
          place = { x: -0.635, z };
          break;
        }
      }
      assert.ok(place);
      await action({ place });
      await wait(65);
    }
    const bothMs = await action({
      shot: { angle: i ? i * 0.08 : 0, power: i ? 0.18 : 0.85, spin: { x: 0, y: 0 } },
    });
    row.shots.push({ measured, bothMs });
    if (i === 3) {
      b.socket.terminate();
      b = await connect(delay);
      if (club) {
        session = await login(b, { kind: 'resume', session }, delta);
        await b.send('recover', { room, ticket });
      } else await b.send('resume', { room, ticket, delta });
      ticket = (await b.read('welcome')).ticket;
      assert.deepEqual((await b.read('state', (m) => m.recovery)).game, game);
      row.reconnects++;
    }
    await a.send('settled', { revision });
    await b.send('settled', { revision });
    await a.read('state', (m) => m.revision === revision && !m.busy && !m.waiting);
    await wait(duration ? 1000 : 350);
  }
  assert.equal(game.phase, 'game_over');
  await a.send('leave');
  await b.read('closed');
  a.socket.close();
  b.socket.close();
  rows.push(row);
}
try {
  await ready();
  start = now();
  await sample();
  if (!duration) {
    for (const [i, ms] of [0, 25, 50, 100, 150, 200, 300, 100].entries()) {
      await match(i, ms, i === 7);
      await sample();
    }
  } else {
    let next = 60000;
    for (let n = 0; now() - start < duration * 1000; n++) {
      await Promise.all(Array.from({ length: rooms }, (_, k) => match(n + k, 0, false)));
      if (now() - start >= next) {
        await sample();
        if (club && next % 900000 === 0 && now() - start < duration * 1000) {
          server.send('stop');
          await once(server, 'exit');
          server = launch();
          await ready();
        }
        next += 60000;
      }
    }
  }
  await sample();
} finally {
  if (server.connected) {
    server.send('stop');
    await once(server, 'exit');
  }
}
