import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fixture } from './fixture.mjs';
import { settings } from './config.mjs';
import { Hub, stored } from './hub.mjs';
import { openStore } from './store.mjs';
import { token } from './identity.mjs';
import { inventory } from './verify.mjs';

const guest = { kind: 'guest', name: 'Ana' };
const account = { kind: 'account' };
const resume = (session) => ({ kind: 'resume', session });
const config = (category, variant = 'eight') => ({ category, style: 'chaos', variant });
const ready = { revision: 0, seq: 1 };
function run(t) {
  const { env, assertion, dir } = fixture();
  const policy = settings(env);
  let time = Date.now();
  const now = () => time;
  const start = () => openStore(policy, (r) => stored.parse(r), now);
  let db = start();
  let hub = new Hub(policy, db, {}, now);
  t.after(() => {
    hub.dispose();
    db.close();
  });
  function link(identity, header, address) {
    const replies = [];
    const raw = {
      buffered: 0,
      send: (s) => replies.push(JSON.parse(s)),
      close() {
        this.closed = true;
      },
    };
    const c = hub.connect(raw, header, address);
    const send = (type, m = {}) => hub.receive(raw, JSON.stringify({ v: 1, type, ...m }));
    const got = (k) => replies.findLast((r) => r.type === k);
    if (identity) assert.ok(send('login', { protocol: 2, identity }));
    return { raw, c, replies, send, got };
  }
  function restart() {
    hub.dispose();
    db.close();
    db = start();
    hub = new Hub(policy, db, {}, now);
  }
  function pair(kind = 'private') {
    const [a, b] = ['A', 'B'].map((sub) =>
      kind === 'ranked' ? link(account, assertion(sub, time)) : link(guest),
    );
    assert.ok(a.send('open', { config: config(kind) }));
    if (kind === 'ranked') assert.ok(b.send('open', { config: config(kind) }));
    else {
      const { room, invitation } = a.got('welcome');
      assert.ok(b.send('enter', { room, invitation }));
    }
    assert.ok(a.send('ready', ready));
    assert.ok(b.send('ready', ready));
    return [a, b];
  }
  return {
    get hub() {
      return hub;
    },
    get db() {
      return db;
    },
    assertion,
    dir,
    policy,
    env,
    link,
    restart,
    pair,
    advance(ms) {
      time += ms;
      hub.step();
    },
  };
}

test('refuses stray data, internal references and non-empty secret templates before hashing', () => {
  for (const [file, contents] of [
    ['.env', ''],
    ['service/matches.sqlite', ''],
    ['web/rooms.json', '{}'],
    ['web/assets/entry.js', 'node:sqlite'],
    ['web/assets/entry.js', 'ws://localhost'],
    ['service.env.txt', 'IGNITE_STORAGE_KEY=unexpected'],
  ]) {
    const root = join(fixture().dir, 'sample');
    mkdirSync(join(root, 'web', 'assets'), { recursive: true });
    mkdirSync(join(root, 'service'));
    writeFileSync(join(root, file), contents);
    assert.throws(() => inventory(root));
  }
});
test('rejects insecure, incomplete, unbounded and ambiguous settings', () => {
  const { env } = fixture();
  for (const override of [
    { IGNITE_ENV: '' },
    { IGNITE_STORAGE_KEY: '' },
    { IGNITE_ORIGIN: 'http://game.test' },
    { IGNITE_ORIGIN: 'https://game.test/' },
    { IGNITE_DATA: 'relative' },
    { IGNITE_ISSUER: '' },
    { IGNITE_MAX_ROOMS: '9' },
    { IGNITE_MAX_CONNECTIONS: '1' },
    { IGNITE_RECONNECT_TIMEOUT: '999' },
  ])
    assert.throws(() => settings({ ...env, ...override }));
  assert.equal(settings(env).bind, '127.0.0.1');
});
test('signed gateway assertions are scoped, single use and bound to the resumed principal', (t) => {
  const { db, assertion } = run(t);
  for (const a of [
    undefined,
    assertion('X') + 'A',
    assertion('X', Date.now() - 40000),
    assertion('X', Date.now(), { aud: 'other' }),
    assertion('X', Date.now(), { admin: true }),
    fixture().assertion('X'),
  ])
    assert.throws(() => db.login(account, a));
  const proof = assertion('X'),
    user = db.login(account, proof);
  assert.throws(() => db.login(account, proof));
  assert.throws(() => db.login(resume(user.session), assertion('Y')));
  assert.throws(() => db.login(resume(user.session)));
  const next = db.login(resume(user.session), assertion('X'));
  assert.equal(next.id === user.id, true);
  db.confirm(user.id);
  assert.throws(() => db.login(resume(user.session), assertion('X')));
  db.revoke(user.id);
  assert.throws(() => db.login(resume(next.session), assertion('X')));
});
test('guest rotation, logout, expiry and exclusive control', (t) => {
  const f = run(t),
    a = f.link(guest);
  const old = a.got('authenticated').session;
  const b = f.link(resume(old));
  assert.ok(a.raw.closed);
  assert.equal(a.send('profile'), false);
  assert.ok(b.send('profile'));
  assert.throws(() => f.db.login(resume(old)));
  assert.ok(b.send('logout'));
  assert.throws(() => f.db.login(resume(b.got('authenticated').session)));
  const c = f.link(guest);
  f.advance(f.policy.sessionMs + 1);
  assert.ok(c.raw.closed);
  assert.throws(() => f.db.login(resume(c.got('authenticated').session)));
});
test('closed schemas and authorization for stats, ranked games and seats', (t) => {
  const f = run(t),
    a = f.link();
  assert.equal(a.send('profile'), false);
  assert.equal(a.send('login', { protocol: 1, identity: guest }), false);
  assert.equal(a.send('login', { protocol: 2, identity: { ...guest, account: true } }), false);
  assert.ok(a.send('login', { protocol: 2, identity: guest }));
  for (const [type, body] of [
    ['open', { config: config('ranked') }],
    ['history', { page: 0, filter: 'all', id: token() }],
    ['ranking', { page: 0, rating: 9999 }],
    ['action', { seq: 1, revision: 0, data: { score: 100 } }],
    ['login', { protocol: 2, identity: guest }],
  ])
    assert.equal(a.send(type, body), false);
  a.raw.buffered = 131073;
  a.send('profile');
  assert.ok(a.raw.closed);
});
test('private invites never appear in lists, cannot be replayed and reserve two seats', (t) => {
  const f = run(t),
    [a, b, c] = [1, 2, 3].map(() => f.link(guest));
  a.send('open', { config: config('private') });
  const { room, invitation, ticket } = a.got('welcome');
  c.send('rooms', { filter: 'all', page: 0 });
  assert.deepEqual(c.got('rooms').rows, []);
  assert.equal(c.send('enter', { room }), false);
  assert.equal(c.send('recover', { room, ticket }), false);
  assert.ok(b.send('enter', { room, invitation }));
  assert.equal(c.send('enter', { room, invitation }), false);
  assert.equal(f.hub.status.players, 2);
  a.send('leave');
  assert.equal(f.hub.rooms.size, 0);
  assert.equal(f.hub.seats.size, 0);
});
test('public filters, simultaneous contenders and cancellation', (t) => {
  const f = run(t),
    [a, b, c] = [1, 2, 3].map(() => f.link(guest));
  a.send('open', { config: config('public') });
  assert.equal(a.got('welcome').invitation, undefined);
  c.send('rooms', { filter: 'nine', page: 0 });
  assert.equal(c.got('rooms').rows.length, 0);
  c.send('rooms', { filter: 'eight', page: 0 });
  const [entry] = c.got('rooms').rows;
  assert.deepEqual(Object.keys(entry).sort(), ['config', 'occupancy', 'room']);
  assert.equal([b, c].filter((p) => p.send('enter', { room: entry.room })).length, 1);
  a.send('leave');
  assert.equal(f.hub.status.rooms, 0);
});
test('matchmaking uses compatible rules, removes cancellations, disconnects and timeouts', (t) => {
  const f = run(t),
    [a, b] = [1, 2].map(() => f.link(guest));
  a.send('open', { config: config('quick') });
  b.send('open', { config: config('quick', 'nine') });
  assert.equal(f.hub.status.queued, 2);
  a.send('cancel');
  assert.equal(f.hub.status.queued, 1);
  f.advance(120001);
  assert.equal(f.hub.status.queued, 0);
  a.send('open', { config: config('quick') });
  f.hub.disconnect(a.raw);
  assert.equal(f.hub.status.queued, 0);
  f.hub.draining = true;
  assert.equal(b.send('open', { config: config('public') }), false);
});
test('rate limit per principal and bounded registration', (t) => {
  const f = run(t),
    a = f.link(guest);
  for (let i = 0; i < 12; i++) {
    assert.ok(a.send('open', { config: config('quick') }));
    a.send('cancel');
  }
  assert.equal(a.send('open', { config: config('quick') }), false);
  assert.equal(a.got('error').code, 'rate');
  for (let i = 0; i < 59; i++) {
    const c = f.link(guest);
    c.send('logout');
  }
  assert.equal(f.link().send('login', { protocol: 2, identity: guest }), false);
});
test('ranked result, forfeit and Elo are idempotent and recover after restart', (t) => {
  const f = run(t),
    [a, b] = f.pair('ranked');
  const [row] = f.db.restore();
  assert.equal(row.revision, 1);
  assert.ok(a.send('leave'));
  const terminal = {
    state: { ...row, game: { ...row.game, phase: 'game_over', winner: 'cpu' } },
    forfeit: true,
  };
  f.db.commit(row.room, undefined, terminal);
  f.restart();
  const p = f.db.profile(a.c.user.id);
  assert.equal(p.games, 1);
  assert.equal(p.abandons, 1);
  assert.equal(p.rating, 1188);
  assert.equal(f.db.profile(b.c.user.id).rating, 1212);
  assert.equal(f.db.ranking(0).length, 2);
  assert.equal(f.db.history(a.c.user.id, 0, 'private').length, 0);
  assert.equal(f.db.history(a.c.user.id, 0, 'ranked').length, 1);
  assert.equal(f.db.restore().length, 0);
});
test('a guest game does not enter the ranking and retained history expires', (t) => {
  const f = run(t),
    [a, b] = f.pair();
  f.hub.disconnect(a.raw);
  f.advance(f.policy.grace + 1);
  assert.equal(f.db.profile(b.c.user.id).wins, 1);
  assert.equal(f.db.ranking(0).length, 0);
  f.advance(91 * 86400000);
  assert.equal(f.db.history(b.c.user.id, 0, 'all').length, 0);
});
test('recover a persisted game with two fresh links, reject an obsolete seat ticket', (t) => {
  const f = run(t),
    players = f.pair();
  f.restart();
  for (const p of players) {
    const { room, ticket } = p.got('welcome');
    const a = f.link(resume(p.got('authenticated').session));
    assert.ok(a.send('recover', { room, ticket }));
    assert.equal(a.got('state').revision, 1);
    assert.ok(a.got('state').recovery);
    a.send('ping', { time: 1 });
    f.hub.disconnect(a.raw);
    const b = f.link(resume(a.got('authenticated').session));
    assert.equal(b.send('recover', { room, ticket }), false);
    assert.ok(b.send('recover', { room, ticket: a.got('welcome').ticket }));
  }
  assert.equal(f.hub.status.players, 2);
});
test('server outage with one returning player is not a forfeit', (t) => {
  const f = run(t),
    [a] = f.pair();
  f.restart();
  const { room, ticket } = a.got('welcome');
  assert.ok(f.link(resume(a.got('authenticated').session)).send('recover', { room, ticket }));
  f.advance(f.policy.grace + 1);
  assert.equal(f.db.profile(a.c.user.id).games, 0);
  assert.equal(f.hub.status.rooms, 0);
});
test('integrity and migration gates reject future versions and damaged data', () => {
  const { env } = fixture(),
    policy = settings(env);
  mkdirSync(policy.data);
  const path = join(policy.data, 'matches.sqlite');
  const db = new DatabaseSync(path);
  db.exec('PRAGMA user_version=9');
  db.close();
  assert.throws(() => openStore(policy, stored.parse));
  writeFileSync(path, 'corrupt storage');
  assert.throws(() => openStore(policy, stored.parse));
  assert.throws(() => openStore({ ...policy, data: path }, stored.parse));
});
test('a modified checkpoint fails closed and cannot be silently imported', async (t) => {
  const f = run(t);
  f.pair();
  const path = join(f.dir, 'matches.sqlite');
  await f.db.backup(path);
  await assert.rejects(f.db.backup(path));
  const db = new DatabaseSync(path);
  db.exec("UPDATE rooms SET body='{}'");
  db.close();
  const damaged = openStore({ ...f.policy, data: f.dir }, stored.parse);
  try {
    assert.throws(() => damaged.restore());
  } finally {
    damaged.close();
  }
});
test('partial result writes roll back and degrade readiness', (t) => {
  const f = run(t);
  f.pair();
  const [row] = f.db.restore();
  row.game.phase = 'game_over';
  row.game.sides.cpu.score = null;
  assert.throws(() => f.db.commit(row.room, row));
  assert.ok(f.hub.status.maintenance);
  assert.equal(f.db.profile(row.seats[0].subject).games, 0);
  assert.notEqual(f.db.restore()[0].game.phase, 'game_over');
});
test('a steady service refuses missing storage or a different master key between games', () => {
  const { env } = fixture();
  const policy = settings(env);
  const open = (p) => openStore(p, stored.parse, Date.now, false);
  assert.throws(() => open(policy));
  openStore(policy, stored.parse).close();
  assert.throws(() => open({ ...policy, storageKey: token() }));
  open(policy).close();
  assert.throws(() => settings({ ...env, IGNITE_MAX_ROOMS: '3' }));
  assert.throws(() => settings({ ...env, IGNITE_MAX_CONNECTIONS: '13' }));
  assert.throws(() =>
    settings({ ...env, IGNITE_ENV: 'production', IGNITE_ORIGIN: 'https://game.example.invalid' }),
  );
});
test('migration upgrades the pre-release database, preserving results and the schema guard', () => {
  const { env } = fixture(),
    policy = settings(env);
  mkdirSync(policy.data);
  const db = new DatabaseSync(join(policy.data, 'matches.sqlite'));
  db.exec(readFileSync(new URL('./001.sql', import.meta.url), 'utf8'));
  const id = token();
  db.prepare('INSERT INTO players(id,label,account,rating,updated) VALUES(?,?,?,?,?)').run(
    id,
    'QA',
    1,
    1240,
    Date.now(),
  );
  db.close();
  assert.throws(() => openStore(policy, stored.parse, Date.now, false));
  const upgraded = openStore(policy, stored.parse);
  try {
    assert.equal(upgraded.profile(id).rating, 1240);
  } finally {
    upgraded.close();
  }
});

test('a lost rotation reply does not cost the session or the seat, even across a restart', (t) => {
  const f = run(t),
    [a, b] = f.pair();
  const { room, ticket } = a.got('welcome');
  let session = a.got('authenticated').session;
  for (const drop of [(p) => f.hub.disconnect(p.raw), () => f.restart()]) {
    drop(a);
    // The new session never arrives, so the browser presents the previous one again.
    drop(f.link(resume(session)));
    // Now it arrives, but the new seat ticket is lost.
    const lost = f.link(resume(session));
    session = lost.got('authenticated').session;
    assert.ok(lost.send('recover', { room, ticket }));
    drop(lost);
  }
  const back = f.link(resume(session));
  assert.ok(back.send('recover', { room, ticket }));
  // The first message after the reply proves receipt and retires the old pair.
  back.send('ping', { time: 1 });
  f.hub.disconnect(back.raw);
  assert.throws(() => f.db.login(resume(session)));
  const last = f.link(resume(back.got('authenticated').session));
  assert.equal(last.send('recover', { room, ticket }), false);
  assert.ok(last.send('recover', { room, ticket: back.got('welcome').ticket }));
  assert.ok(b.replies.length);
});
test('a stalled turn forfeits, and reconnecting does not restart its clock', (t) => {
  const f = run(t),
    [a, b] = f.pair();
  assert.ok(a.got('state').left <= f.policy.idle.turn);
  f.advance(f.policy.idle.turn - 1000);
  const { room, ticket } = a.got('welcome');
  f.hub.disconnect(a.raw);
  f.advance(5000);
  const back = f.link(resume(a.got('authenticated').session));
  assert.ok(back.send('recover', { room, ticket }));
  assert.ok(back.got('state').left <= 1000);
  assert.equal(f.hub.status.rooms, 1);
  f.advance(1001);
  assert.equal(f.hub.status.rooms, 0);
  assert.equal(b.got('closed').reason, 'idle');
  assert.ok(b.got('closed').forfeit);
  assert.equal(f.db.profile(back.c.user.id).abandons, 1);
  assert.equal(f.db.profile(b.c.user.id).wins, 1);
});
test('abandoned lobbies and dashboards free their shared capacity', (t) => {
  const f = run(t),
    [host, idle] = [1, 2].map(() => f.link(guest));
  host.send('open', { config: config('public') });
  for (let i = 0; i < 3; i++) {
    f.advance(f.policy.idle.lobby / 3);
    idle.send('ping', { time: 1 });
  }
  f.advance(1);
  assert.equal(host.got('closed').reason, 'idle');
  assert.equal(f.hub.status.rooms, 0);
  assert.equal(idle.got('error').code, 'idle');
  assert.ok(idle.raw.closed);
  // An idle dashboard keeps its identity. Only the connection is released.
  assert.ok(f.link(resume(idle.got('authenticated').session)).got('authenticated'));
});
test('guests without results are purged, except while a reserved seat still needs them', (t) => {
  const f = run(t),
    [a, b] = f.pair(),
    ids = [a, b].map((p) => p.c.user.id),
    visitor = f.link(guest);
  f.hub.disconnect(a.raw);
  const back = f.link(resume(a.got('authenticated').session));
  back.send('logout');
  visitor.send('logout');
  f.advance(60001);
  assert.equal(f.db.profile(visitor.c.user.id).rating, undefined);
  assert.equal(f.db.profile(ids[0]).rating, 1200);
  f.advance(f.policy.grace);
  assert.ok(!f.hub.status.maintenance);
  assert.equal(f.db.profile(ids[1]).wins, 1);
});
test('one address cannot spend every guest registration', (t) => {
  const f = run(t);
  const attempt = (address) => {
    const c = f.link(undefined, undefined, address);
    return c.send('login', { protocol: 2, identity: guest });
  };
  for (let i = 0; i < 20; i++) assert.ok(attempt('192.0.2.1'));
  assert.equal(attempt('192.0.2.1'), false);
  assert.ok(attempt('192.0.2.2'));
});
