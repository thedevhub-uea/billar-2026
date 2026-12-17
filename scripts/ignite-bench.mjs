import { createServer } from 'vite';
import { cpus, release, platform } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
import process from 'node:process';

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
const rows = [];
function measure(name, work, count = 40, warmup = 10) {
  for (let i = 0; i < warmup; i++) work();
  const times = [];
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    work();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  const p = (q) => +times[Math.ceil(q * count) - 1].toFixed(4);
  rows.push({
    name,
    warmup,
    count,
    p50: p(0.5),
    p90: p(0.9),
    p95: p(0.95),
    p99: p(0.99),
    totalMs: times.reduce((a, b) => a + b),
    times,
  });
}
try {
  const { gamePhysics } = await vite.ssrLoadModule('/src/adapters/ignite/game-physics.ts');
  const rack = gamePhysics.createRack('club', 'duel');
  let result;
  measure(
    'Pocket Chaos break',
    () => {
      result = gamePhysics.simulate(rack, { angle: 0, power: 0.8, spin: { x: 0, y: 0 } });
    },
    20,
    4,
  );
  const hash = createHash('sha256').update(JSON.stringify(result)).digest('hex');
  if (process.argv[2] !== 'baseline') {
    const { bench } = await vite.ssrLoadModule('/tests/ignite/bench.ts');
    await bench(measure);
  }
  const report = {
    schema: 1,
    arch: process.arch,
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    node: process.version,
    os: platform() + ' ' + release(),
    cpu: cpus()[0].model,
    backend: 'CPU',
    units: 'ms / operation',
    hash,
    heap: process.memoryUsage(),
    rows,
  };
  const root = process.env.IGNITE_REPORT_DIR ?? 'docs/ignite/reports';
  mkdirSync(root, { recursive: true });
  const dest = root + '/' + (process.argv[2] === 'baseline' ? 'baseline' : 'cpu');
  writeFileSync(dest + '.json', JSON.stringify(report, null, 2) + '\n');
  const table = [
    '| CPU (ms) | warmup | n | p50 | p95 | p99 |',
    '|---|---:|---:|---:|---:|---:|',
    ...rows.map((r) => [r.name, r.warmup, r.count, r.p50, r.p95, r.p99].join(' | ')),
  ].join('\n');
  writeFileSync(
    dest + '.md',
    '# ' +
      report.cpu +
      ' · ' +
      report.os +
      ' · Node ' +
      report.node +
      '\n\n' +
      report.commit +
      '\n\n' +
      table +
      '\n\nPocket Chaos SHA256 `' +
      hash +
      '`\n',
  );
  console.info(table, hash);
} finally {
  await vite.close();
}
