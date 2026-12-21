// Continuous play against the packaged release inside a container with the platform's limits.
// Usage: node scripts/online/soak.mjs <seconds> [image] [seconds between kills, 0 = never]
import { execFileSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { applyDuelDelta } from '../../.ignite/table/duel.js';

const seconds = Number(process.argv[2] ?? 60),
  image = process.argv[3] ?? 'ignite-qa:local',
  killEvery = Number(process.argv[4] ?? 0) * 1000;
if (!(seconds >= 10 && seconds <= 7200)) throw Error('Seconds');
const name = 'ignite-soak-' + randomBytes(3).toString('hex'),
  volume = name + '-data',
  // Several short runs may share the machine. A lower quota approximates a slower processor.
  port = 20100 + Math.floor(Math.random() * 90),
  cpus = process.env.SOAK_CPUS ?? '0.5',
  host = 'platform.test',
  key = randomBytes(32).toString('hex');
const docker = (...args) =>
  execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function run() {
  // Same flags as the hosting platform, including its memory, CPU and process limits.
  docker(
    ...['run', '--detach', '--name', name, '--read-only', '--tmpfs', '/tmp:rw,size=64m'],
    ...['--volume', volume + ':/data', '--cap-drop', 'ALL'],
    ...['--security-opt', 'no-new-privileges', '--user', '10001:10001'],
    ...['--memory', '256m', '--cpus', cpus, '--pids-limit', '128'],
    ...['--publish', '127.0.0.1:' + port + ':8000'],
    ...['--env', 'PORT=8000', '--env', 'DATA_DIR=/data', '--env', 'HOME=/tmp'],
    ...['--env', 'IGNITE_ENV=test', '--env', 'IGNITE_ORIGIN=https://' + host],
    ...['--env', 'IGNITE_STORAGE_KEY=' + key],
    ...[image, 'sh', '-c', 'exec node service/main.mjs serve'],
  );
}
const now = () => Math.round(performance.now());
const report = {
  seconds,
  cpus,
  image: docker('image', 'inspect', '--format', '{{.Id}}', image),
  matches: 0,
  shots: 0,
  drops: 0,
  kills: 0,
  recoveries: 0,
  lobbies: 0,
  divergences: 0,
  rejected: 0,
  probes: 0,
  errors: [],
  rtt: [],
  confirm: [],
  outage: [],
  bytes: { delta: 0, full: 0 },
  windows: [],
};
let over = false;
const bots = [];
// The two encodings may order keys differently. Only the values have to match.
const canonical = (value) =>
  value && typeof value === 'object'
    ? Array.isArray(value)
      ? value.map(canonical)
      : Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, canonical(value[k])]),
        )
    : value;

/** A guest that survives connection loss exactly like the browser client. */
class Bot {
  revision = 0;
  frames = [];
  hashes = new Map();
  constructor(label, delta) {
    Object.assign(this, { label, delta, address: '198.51.100.' + Bot.next++ });
    bots.push(this);
  }
  static next = 1;
  async connect() {
    for (let tries = 0; ; tries++) {
      try {
        return await this.open();
      } catch (e) {
        // A refused socket is expected while the container restarts.
        if (tries > 400 || e.message === 'gone') throw e;
        await wait(150);
      }
    }
  }
  async open() {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/online/sync', {
      origin: 'null',
      headers: { host, 'x-forwarded-proto': 'https', 'x-forwarded-for': this.address },
      handshakeTimeout: 3000,
    });
    this.ws = ws;
    this.frames = [];
    this.seq = 0;
    this.lost = false;
    ws.on('message', (raw) => ws === this.ws && this.take(raw));
    ws.on('close', () => ws === this.ws && (this.lost = true));
    ws.on('error', () => {});
    await new Promise((ok, no) => ws.once('open', ok).once('close', () => no(Error('closed'))));
    this.send('login', {
      protocol: 2,
      delta: this.delta,
      identity: this.session
        ? { kind: 'resume', session: this.session }
        : { kind: 'guest', name: this.label },
    });
    this.session = (await this.read('authenticated')).session;
    if (this.seat) {
      this.send('recover', this.seat);
      const reply = await Promise.any([
        this.read('state', (m) => m.recovery),
        this.read('error', (m) => m.code === 'expired'),
      ]);
      if (reply.type === 'error') {
        // Only rooms with a started match are stored. A lobby does not outlive its process.
        this.seat = undefined;
        throw Error('gone');
      }
      report.recoveries++;
    }
  }
  take(raw) {
    const m = JSON.parse(raw);
    if (m.type === 'welcome') {
      this.seat = { room: m.room, ticket: m.ticket };
      this.seq = 0;
      this.invitation = m.invitation ?? this.invitation;
    }
    if (m.type === 'state' && (m.game || m.delta)) {
      if (m.delta) {
        assert.equal(m.base, this.revision, 'delta base');
        report.bytes.delta += raw.length;
        m.game = applyDuelDelta(this.game, m.delta);
        report.bytes.full += Buffer.byteLength(
          JSON.stringify({ ...m, delta: undefined, base: undefined }),
        );
      }
      this.game = m.game;
      const hash = createHash('sha256')
        .update(JSON.stringify(canonical(m.game)))
        .digest('hex');
      const known = this.hashes.get(m.revision);
      if (known && known !== hash) report.divergences++;
      this.hashes.set(m.revision, hash);
    }
    if (m.type === 'state') {
      this.revision = m.revision;
      this.ready = !m.waiting && !m.busy;
    }
    if (m.type === 'error') this.refusal = m.code;
    this.frames.push(m);
    if (this.frames.length > 200) this.frames.shift();
  }
  send(type, data) {
    if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ v: 1, type, ...data }));
  }
  turn(type, data) {
    this.send(type, { revision: this.revision, seq: ++this.seq, data });
  }
  async read(type, filter = () => true, limit = 15000) {
    for (const end = now() + limit; now() < end; await wait(4)) {
      const i = this.frames.findIndex((m) => m.type === type && filter(m));
      if (i >= 0) return this.frames.splice(i, 1)[0];
      if (this.lost) throw Error('lost');
    }
    throw Error(this.label + ' missing ' + type);
  }
  /** Reconnect as needed until the predicate holds. */
  async until(done, act) {
    for (const end = now() + 40000; ; await wait(4)) {
      if (this.lost) {
        const since = now();
        await this.connect();
        report.outage.push(now() - since);
        act?.();
      }
      if (done()) return;
      if (now() > end)
        throw Error(
          [this.label, 'stuck', this.revision, this.ready, this.game?.phase, this.refusal].join(
            ' ',
          ),
        );
    }
  }
}
async function duel(a, b, n) {
  const pair = [a, b];
  for (const p of pair) {
    p.seat = p.game = undefined;
    p.hashes.clear();
    p.revision = 0;
  }
  a.send('open', {
    config: { variant: n % 2 ? 'nine' : 'eight', style: 'chaos', category: 'private' },
  });
  await a.until(
    () => a.seat,
    () =>
      a.send('open', {
        config: { variant: n % 2 ? 'nine' : 'eight', style: 'chaos', category: 'private' },
      }),
  );
  b.send('enter', { room: a.seat.room, invitation: a.invitation });
  await b.until(() => b.seat);
  await a.until(() => a.ready);
  for (const p of pair) p.turn('ready');
  await Promise.all(pair.map((p) => p.until(() => p.game)));
  while (a.game.phase !== 'game_over') {
    const actor = a.game.turn === 'player' ? a : b,
      { game } = actor,
      target = actor.revision + 1;
    let data;
    if (game.phase === 'placing') {
      const free = (z) =>
        game.physics.balls.every(
          (q) => !q.id || q.potted || Math.hypot(q.pos.x + 0.635, q.pos.z - z) > 0.058,
        );
      const z = Array.from({ length: 20 }, (_, j) => Math.ceil(j / 2) * 0.05 * (j % 2 ? 1 : -1));
      data = { place: { x: -0.635, z: z.find(free) } };
    } else
      data = {
        shot: {
          angle: game.isBreak ? 0 : (Math.random() * 2 - 1) * Math.PI,
          power: game.isBreak ? 0.85 : 0.15 + Math.random() * 0.8,
          spin: { x: Math.random() - 0.5, y: Math.random() - 0.5 },
        },
      };
    await Promise.all(pair.map((p) => p.until(() => p.ready)));
    const ping = Date.now();
    actor.send('ping', { time: ping });
    await actor
      .read('pong', (m) => m.time === ping)
      .then(
        () => report.rtt.push(Date.now() - ping),
        () => {},
      );
    const began = now();
    let interrupted = false;
    const act = () => actor.revision < target && actor.turn('action', data);
    act();
    await Promise.all(
      pair.map((p) =>
        p.until(
          () => p.revision >= target,
          () => {
            interrupted = true;
            // The other seat may still be away, so repeat once both are back.
            void (async () => {
              while (actor.revision < target && !actor.ready && !actor.lost) await wait(20);
              act();
            })();
          },
        ),
      ),
    );
    if (!interrupted) report.confirm.push(now() - began);
    if (a.hashes.get(target) !== b.hashes.get(target)) report.divergences++;
    if (data.shot) {
      report.shots++;
      if (Math.random() < 0.05) {
        report.drops++;
        const victim = pair[Math.random() < 0.5 ? 0 : 1];
        victim.lost = true;
        victim.ws.terminate();
      }
      await Promise.all(pair.map((p) => p.until(() => true)));
      for (const p of pair) p.turn('settled');
      await wait(900);
    }
  }
  // Leaving closes the room for both and keeps the finished result.
  await a.until(() => true);
  a.send('leave');
  await b.read('closed').catch(() => {});
  a.seat = b.seat = undefined;
  await wait(100);
  report.matches++;
}
async function table(i) {
  const pair = [new Bot('A' + i, true), new Bot('B' + i, false)];
  await Promise.all(pair.map((p) => p.connect()));
  let played = 0;
  while (!over) {
    try {
      await duel(...pair, played);
      played++;
    } catch (e) {
      if (e.message === 'gone' && !pair.some((p) => p.game)) report.lobbies++;
      else report.errors.push(e.message);
      if (report.errors.length > 20) throw e;
      for (const p of pair) {
        p.send('leave');
        p.seat = undefined;
        p.ws.close();
        await p.connect();
      }
    }
  }
  // Every finished match is stored exactly once for both players.
  for (const p of pair) {
    p.seat = undefined;
    if (p.lost || p.ws.readyState !== 1) await p.connect();
    p.send('profile');
    const { stats } = await p.read('profile');
    if (stats.games !== played)
      report.errors.push(`${p.label} ${stats.games} of ${played} results`);
  }
}
/** Hostile but local traffic: every frame must be refused without affecting the matches. */
async function noise() {
  const frames = [
    '{',
    '[]',
    '{"v":1,"type":"profile"}',
    'x'.repeat(3000),
    '{"v":1,"type":"action"}',
  ];
  for (let i = 0; !over; i++) {
    await new Promise((done) => {
      const ws = new WebSocket('ws://127.0.0.1:' + port + '/online/sync', {
        origin: i % 4 ? 'null' : 'https://evil.test',
        headers: { host, 'x-forwarded-proto': 'https', 'x-forwarded-for': '203.0.113.66' },
      });
      ws.on('open', () => ws.send(frames[i % frames.length]));
      ws.on('error', () => {});
      ws.on('close', done);
    });
    report.probes++;
    await wait(1500);
  }
}
const began = now();
function sample() {
  const [current, peak, stat, events, rss, disk] = docker(
    'exec',
    name,
    'sh',
    '-c',
    'cd /sys/fs/cgroup; cat memory.current memory.peak; echo @; cat cpu.stat; echo @; cat memory.events; echo @; grep -E "VmRSS|VmHWM|Threads" /proc/1/status; echo @; ls -l /proc/1/fd | wc -l; du -sk /data | cut -f1',
  )
    .replace('\n', '@')
    .split('@')
    .map((s) => s.trim());
  const fields = (text) =>
    Object.fromEntries(
      text.split('\n').map((l) => [l.split(/[:\s]+/)[0], Number(l.split(/[:\s]+/)[1])]),
    );
  const [handles, data] = disk.split('\n').map(Number);
  report.windows.push({
    elapsed: now() - began,
    matches: report.matches,
    memory: Number(current),
    peak: Number(peak),
    cpu: fields(stat),
    oom: fields(events).oom_kill,
    process: fields(rss),
    handles,
    dataKiB: data,
    client: process.memoryUsage().rss,
  });
  const w = report.windows.at(-1);
  console.info(
    Math.round(w.elapsed / 1000) + ' s',
    report.matches + ' matches',
    Math.round(w.process.VmRSS / 1024) + ' MiB rss',
    Math.round(w.peak / 1048576) + ' MiB peak',
    'divergences ' + report.divergences,
    'errors ' + report.errors.length,
  );
  if (process.env.SOAK_DEBUG)
    for (const b of bots)
      console.info(
        [b.label, b.revision, b.ready, b.lost, b.seat?.room, b.game?.phase, b.refusal].join(' '),
      );
}
const percentiles = (list) => {
  const s = [...list].sort((x, y) => x - y);
  return s.length
    ? Object.fromEntries(
        [50, 95, 99, 100].map((p) => ['p' + p, s[Math.ceil((s.length * p) / 100) - 1]]),
      )
    : null;
};
try {
  run();
  let last = now(),
    nextSample = now() + 5000;
  const tables = Promise.all([table(1), table(2), noise()]);
  const control = (async () => {
    while (now() - began < seconds * 1000) {
      await wait(250);
      if (killEvery && now() - last > killEvery && seconds * 1000 - (now() - began) > 30000) {
        last = now();
        // The platform removes the running container before it starts the new one.
        sample();
        docker('rm', '--force', name);
        run();
        report.kills++;
        await wait(3000);
      }
      if (now() > nextSample) {
        sample();
        nextSample = now() + Math.min(60000, Math.max(10000, seconds * 100));
      }
    }
    over = true;
  })();
  await Promise.all([control, tables]);
  sample();
  report.logs = docker('logs', name)
    .split('\n')
    .filter((l) => /event/.test(l));
  assert.equal(report.divergences, 0);
  assert.deepEqual(report.errors, []);
} catch (e) {
  report.failure = e.message;
  process.exitCode = 1;
  console.error(e);
} finally {
  const { rtt, confirm, outage, ...rest } = report;
  const summary = {
    ...rest,
    elapsed: (now() - began) / 1000,
    rttMs: percentiles(rtt),
    confirmMs: percentiles(confirm),
    outageMs: percentiles(outage),
  };
  writeFileSync(
    '.ignite/soak-' + seconds + '-' + cpus + '.json',
    JSON.stringify(summary, null, 1) + '\n',
  );
  console.info(JSON.stringify({ ...summary, windows: undefined }));
  docker('rm', '--force', name);
  docker('volume', 'rm', volume);
}
