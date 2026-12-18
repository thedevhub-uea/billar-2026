import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { strict as assert } from 'node:assert';
import process from 'node:process';

const dir = resolve(process.argv[2] || 'docs/optimization/evidence');
const list = readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .sort();
const rows = [['file', 'case', 'metric', 'p50', 'p90', 'p95', 'p99', 'p999', 'n', 'unit']];
const commits = new Set();
for (const name of list) {
  const data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
  commits.add(data.commit);
  if (name.endsWith('-entries.json')) {
    assert.deepEqual(data.errors, []);
    assert(data.f8 && data.lost && data.reloaded && !data.restored[4] && !data.canvas[4]);
    continue;
  }
  assert.deepEqual(
    data.cases.map((c) => c.id),
    data.list,
    name,
  );
  const pixelHashes = new Set();
  for (const c of data.cases) {
    const vector = (metric, v, unit = 'ms') => {
      if (!v) return;
      assert([5, 6].includes(v.length));
      assert(v.every(Number.isFinite));
      assert.deepEqual(
        v.slice(0, -1),
        v.slice(0, -1).sort((a, b) => a - b),
      );
      rows.push([name, c.id, metric, ...v.slice(0, 4), v.length === 6 ? v[4] : '', v.at(-1), unit]);
    };
    if (c.error !== undefined) assert.equal(c.error, 0, name);
    if (c.frame) {
      assert.equal(c.frame.at(-1), data.frames * data.reps);
      assert.equal(c.stats.submitted, c.stats.drawn);
      assert.equal(
        Object.values(c.passes).reduce((a, p) => a + p.triangles, 0),
        c.info.triangles,
      );
      for (const field of ['frame', 'gpu', 'cpu', 'plan', 'pack', 'sim']) vector(field, c[field]);
      for (const field of ['drawn', 'chunks', 'active', 'steps']) vector(field, c[field], 'count');
      for (const [key, d] of Object.entries(c.passGPU)) vector('gpu-' + key, d);
      if (data.timer && c.gpu) assert.equal(c.gpu.at(-1), data.frames * data.reps);
    }
    if (c.checks) {
      for (const check of c.checks) {
        assert.equal(check.error, 0);
        assert.equal(check.cpu, check.gpu);
        pixelHashes.add(check.pixels);
      }
      for (const k of ['cpu', 'interval', 'texMs']) vector(k, c[k]);
      vector('bytes', c.bytes, 'bytes');
      vector('calls', c.calls, 'count');
    }
    if (c.id === 'full') {
      assert.equal(c.stats.drawn, c.stats.submitted);
      if (data.timer) assert.equal(c.queries, c.chunks);
    }
    if (c.id === 'solve')
      for (const trial of c.cases) {
        assert.equal(trial.digests.length, 1);
        assert(trial.playback.every((p) => p.maxXZ <= 1e-6));
        vector('solve-' + trial.mode, trial.solve);
      }
    if (c.id === 'soak') {
      assert.equal(c.cycles.length, data.reps);
      c.cycles.forEach((v, i) => {
        assert.equal(v.error, 0);
        vector('cycle-' + i, v.frame);
      });
    }
    if (c.id === 'visual') {
      for (const x of Object.values(c.counts))
        assert(x.n === x.survived + x.rejected && x.inside <= x.survived);
      for (const key of ['macro', 'contact', 'orbital', 'segments', 'wake'])
        assert(readFileSync(join(dir, key + '.webp')).length > 100);
    }
  }
  assert(pixelHashes.size <= 1, name);
}
assert(commits.size === 1 && [...commits][0]);
writeFileSync(join(dir, 'summary.csv'), rows.map((a) => a.join(',')).join('\n') + '\n');
console.info(list.length, 'JSON files checked,', rows.length - 1, 'distributions exported.');
