// Continuous play against the packaged release inside a container with the platform's limits.
// Usage: node scripts/online/soak.mjs <seconds> [image] [seconds between kills, 0 = never]
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { players } from './players.mjs';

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
  refused: {},
  probes: 0,
  errors: [],
  rtt: [],
  confirm: [],
  outage: [],
  bytes: { delta: 0, full: 0 },
  windows: [],
};
let over = false;
const { Bot, duel, bots } = players(
  report,
  (bot) =>
    new WebSocket('ws://127.0.0.1:' + port + '/online/sync', {
      origin: 'null',
      headers: { host, 'x-forwarded-proto': 'https', 'x-forwarded-for': bot.address },
      handshakeTimeout: 3000,
    }),
);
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
