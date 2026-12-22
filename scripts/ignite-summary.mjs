// Recompute the review tables from the checked-in windows. No browser required.
import { readFileSync, writeFileSync } from 'node:fs';
const path = 'docs/ignite/programs/rendering-multiplayer-performance/evidence/';
const read = (name) => JSON.parse(readFileSync(path + name + '.json', 'utf8'));
const csv = (name, rows) =>
  writeFileSync(path + name + '.csv', rows.map((r) => r.join(',')).join('\n') + '\n');
const num = (n) => (n === undefined || n === null ? '' : +n.toFixed(3));
function stats(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  return [0.5, 0.95, 0.99, 1].map((p) => num(v[Math.ceil(v.length * p) - 1]));
}
const frames = [
  [
    'suite',
    'sha',
    'scene',
    'mode',
    'quality',
    'buffer',
    'n',
    'fps',
    'frame50',
    'frame95',
    'frame99',
    'max',
    'cpu50',
    'cpu95',
    'cpu99',
    'cpuMax',
    'gpu50',
    'gpu95',
    'gpu99',
    'gpuMax',
    'draws',
    'triangles',
    'heapBytes',
    'targetsBytes',
    'loadMs',
  ],
];
const passes = [
  ['suite', 'sha', 'view', 'mode', 'quality', 'buffer', 'channel', 'n', 'p50', 'p95', 'p99', 'max'],
];
for (const name of [
  'base',
  'final',
  'final-reverse',
  'base-reverse',
  'chrome-matrix',
  'chrome-visual',
  'chrome-effects',
  'chrome-lights',
]) {
  const run = read(name),
    sha = (run.commit ?? run.sha).slice(0, 7);
  for (const r of run.records) {
    const series = (i, k) =>
      r.samples ? r.samples.map((s) => s[i]) : (r.profile.find((s) => s.name === k)?.samples ?? []);
    const buffer = r.buffer.join('x'),
      view = r.name ?? r.view,
      mode = r.label ?? 'medium';
    const f = r.rows ?? series(0);
    frames.push([
      name,
      sha,
      view,
      mode,
      r.quality,
      buffer,
      f.length,
      num(r.fps),
      ...stats(f),
      ...stats(series(1, 'cpu.total')),
      ...stats(series(2, 'gpuFrame')),
      r.calls ?? stats(series(3))[0],
      r.triangles ?? stats(series(4))[0],
      r.heap,
      r.bytes,
      num(r.load),
    ]);
    for (const s of r.profile ?? [])
      if (/^(pass|gpu)\./.test(s.name))
        passes.push([
          name,
          sha,
          view,
          mode,
          r.quality,
          buffer,
          s.name,
          s.samples.length,
          ...stats(s.samples),
        ]);
  }
}
csv('frames', frames);
csv('passes', passes);
const server = [
  [
    'suite',
    'sha',
    'clients',
    'ms',
    'ticks',
    'tick50',
    'tick95',
    'tick99',
    'max',
    'rtt50',
    'rtt95',
    'rtt99',
    'rttMax',
    'rxBytes',
    'txBytes',
    'rssMaxBytes',
    'errors',
    'closed',
    'droppedTicks',
  ],
];
for (const name of ['load-burst', 'load-wave', 'hour']) {
  const a = read(name);
  for (const r of a.records) {
    const w = r.windows,
      end = w.at(-1),
      metric = (k) => end.stats[k] - r.before[k];
    server.push([
      name,
      a.sha.slice(0, 7),
      r.n,
      num(end.elapsed),
      end.ticks,
      ...stats(w.flatMap((x) => x.tickMs)),
      ...stats(w.flatMap((x) => x.rtt)),
      metric('rx'),
      metric('tx'),
      Math.max(...w.map((x) => x.memory.rss)),
      end.errors,
      metric('closed'),
      metric('droppedTicks'),
    ]);
  }
}
csv('server', server);
