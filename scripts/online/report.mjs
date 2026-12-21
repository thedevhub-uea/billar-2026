// Use the last cumulative sample of each server process. Never average percentiles.
// Campaign rows and windows contain synthetic timings, not login credentials.
import { readFileSync } from 'node:fs';
import process from 'node:process';
import assert from 'node:assert/strict';

function summarize(t) {
  const end = t.windows.at(-1),
    clients = end.clients;
  const epochs = t.windows
    .filter((x, i, a) => i === a.length - 1 || x.host.uptime > a[i + 1].host.uptime)
    .map((x) => x.host);
  const sum = (f) => epochs.reduce((n, h) => n + f(h), 0);
  const sumRow = (k) => t.rows.reduce((n, r) => n + (r[k] ?? 0), 0);
  const lastTick = epochs
    .at(-1)
    .profile.map((x) =>
      [x.name, x.p50, x.p95, x.p99, x.peak, x.over].map((v) =>
        typeof v === 'number' ? +v.toFixed(3) : v,
      ),
    );
  function perc(a) {
    a.sort((x, y) => x - y);
    return [0.5, 0.95, 0.99, 1].map((q) => a[Math.ceil(a.length * q) - 1]);
  }
  const shots = t.rows.flatMap((x) => x.shots);
  return {
    games: t.rows.length,
    shots: shots.length,
    seconds: end.elapsed / 1000,
    epochs: epochs.length,
    reconnects: sumRow('reconnects'),
    workerFailures: sum((h) => h.workers?.failures ?? 0),
    queue: Math.max(...epochs.map((x) => x.traffic.maxQueue)),
    dropped: sum((h) => h.traffic.droppedTicks),
    ticks: sum((h) => h.profile[2].count),
    over: sum((h) => h.profile[2].over),
    maxima: [0, 1, 2].map((i) => +Math.max(...epochs.map((h) => h.profile[i].peak)).toFixed(3)),
    lastTick,
    serverRss: Math.max(...t.windows.map((x) => x.host.rss)),
    clientRss: Math.max(...t.windows.map((x) => x.clients.rss)),
    serverCpuSeconds: sum((h) => h.cpu.user + h.cpu.system) / 1e6,
    clientCpuSeconds: (clients.cpu.user + clients.cpu.system) / 1e6,
    rx: sum((h) => h.traffic.rx),
    tx: sum((h) => h.traffic.tx),
    rxMessages: sum((h) => h.traffic.rxMessages),
    txMessages: sum((h) => h.traffic.txMessages),
    delta: sumRow('deltaBytes'),
    previous: sumRow('previousBytes'),
    full: sumRow('equivalentFullBytes'),
    savings: +(100 * (1 - sumRow('deltaBytes') / sumRow('equivalentFullBytes'))).toFixed(2),
    rtt: perc(shots.map((s) => s.measured)),
    confirmation: perc(shots.map((s) => s.bothMs)),
  };
}

for (const path of process.argv.slice(2)) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  assert.ok(data.rows.length > 0 && data.windows.at(-1).matches === data.rows.length);
  assert.ok(data.rows.every((row) => row.shots.length === 12 && row.reconnects === 1));
  const report = summarize(data);
  if (data.duration) assert.ok(report.seconds >= data.duration, 'Incomplete run');
  console.info(JSON.stringify(report));
}
