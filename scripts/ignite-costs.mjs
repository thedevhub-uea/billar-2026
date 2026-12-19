import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { Entities, Particles } from '../.ignite/sdk/index.js';
import { Stage, Three, boxInstances } from '../.ignite/sdk/graphics.js';
import { Profiler } from '../.ignite/sdk/performance.js';

const results = [];
function measure(name, n, fn, runs = 12) {
  const ms = [];
  for (let i = -3; i < runs; i++) {
    const start = performance.now();
    fn();
    if (i >= 0) ms.push(performance.now() - start);
  }
  const sorted = [...ms].sort((a, b) => a - b);
  results.push({
    name,
    n,
    ms,
    p50: sorted[Math.ceil(runs * 0.5) - 1],
    p95: sorted[Math.ceil(runs * 0.95) - 1],
  });
}
const p = new Profiler();
for (const enabled of [false, true]) {
  p.enabled = enabled;
  measure('profiler-' + enabled, 100000, () => {
    for (let i = 0; i < 100000; i++) p.record('cpu.fixed', i % 5);
  });
}
for (const n of [1000, 10000, 50000, 100000, 250000, 500000]) {
  const pool = new Particles(n);
  for (let i = 0; i < n; i++) pool.emit(i, 1, 1, 0, 1, 1, 50);
  measure('simulatedParticles', pool.count, () => pool.step(1 / 60));
}
for (const n of [1000, 10000, 50000, 100000, 250000]) {
  const list = new Entities();
  for (let i = 0; i < n; i++) list.add({ components: { velocity: 1 } });
  measure('activeEntities', n, () =>
    list.each('velocity', (e) => (e.position.x += e.components.velocity)),
  );
  list.dispose();
}
// Exercise the same public methods with the renderer-independent stage fields only.
const cube = new Three.BoxGeometry();
const stage = Object.assign(Object.create(Stage.prototype), { cube, colors: new Map() });
const parent = new Three.Group();
for (const n of [96, 1000, 10000, 50000, 100000]) {
  const specs = Array.from({ length: n }, (_, i) => ({
    position: [i % 20, 1, i / 20],
    size: [1, 1, 1],
    color: 0xabcdee,
  }));
  const direct = () => {
    const m = boxInstances(specs, cube);
    m.material.dispose();
    m.dispose();
  };
  const legacy = () => {
    for (const s of specs) stage.box(s.position, s.size, s.color, parent);
    const release = stage.batch(parent);
    parent.children[0].computeBoundingSphere();
    release();
  };
  if (n <= 10000) measure('stage.box+batch', n, legacy);
  measure('boxInstances', n, direct);
  if (n <= 10000) measure('stage.box+batch.reverse', n, legacy);
}
console.table(results.map(({ name, n, p50, p95 }) => ({ name, n, p50, p95 })));
writeFileSync(
  process.argv[2] ?? '.ignite/costs.json',
  JSON.stringify({
    sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    node: process.version,
    warmup: 3,
    results,
  }) + '\n',
);
