import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const base = 'docs/ignite/integration/rtx-20261217';
const get = (name) => JSON.parse(readFileSync(base + '/' + name + '.json', 'utf8'));
const same = (file, ref) => assert(readFileSync(file).equals(readFileSync(ref)), file);
const demos = ['city', 'drive', 'physics', 'obby', 'water', 'vfx', 'adventure', 'materials'];
const hash = /^[a-f0-9]{40}$/;
const cpu = get('cpu');
assert.match(cpu.commit, hash);
assert.equal(cpu.hash, get('before/cpu').hash);
for (const row of cpu.rows) {
  assert.equal(row.times.length, row.count);
  assert(row.times.every((t) => Number.isFinite(t) && t >= 0));
}
for (const demo of demos) {
  for (const browser of ['chromium', 'firefox', 'webkit', 'd3d']) {
    const r = get('browser/' + browser + '-' + demo);
    assert.equal(r.commit, cpu.commit);
    assert.equal(r.schema, 1);
    assert.deepEqual(r.errors, []);
    assert.equal(r.times.length, browser === 'd3d' ? 300 : 20);
    assert.equal(r.p95, r.times[Math.ceil(r.times.length * 0.95) - 1]);
    assert(r.calls > 0 && r.triangles > 0 && r.width > 0 && r.height > 0);
  }
  const png = readFileSync(base + '/screens/d3d-' + demo + '.png');
  assert.equal(png.readUInt32BE(16), 1920);
  assert.equal(png.readUInt32BE(20), 1080);
}
function profile(name) {
  const r = get(name);
  assert.equal(r.commit, cpu.commit);
  assert.equal(r.schema, 1);
  return r.data;
}
for (const radius of [1, 2, 4]) {
  const r = profile('travel-' + radius);
  assert.deepEqual(r.errors, []);
  assert(r.peakBodies < 180 && r.peakGeometry < 100);
  assert(r.checkpoints.at(-1).distance > (radius === 2 ? 600 : 25));
}
const water = profile('water-passes');
assert.deepEqual(water.errors, []);
assert.equal(water.results.length, 4);
assert(water.results.every((x) => x.calls > 0));
for (const { raw } of profile('tiles').results) {
  assert.equal(raw.length, 40);
  assert(raw.every((p) => p.main >= 0 && p.roundtrip >= 0));
}
const lifetime = profile('lifetimes');
assert.equal(lifetime.data.length, 100);
assert.deepEqual(lifetime.errors, []);
assert.equal(lifetime.data.filter((t) => t.restore).length, 5);
assert(lifetime.data.every((t) => t.width >= 416 && t.height >= 234));
const sessions = profile('sessions');
assert.deepEqual(sessions.map((s) => s.demo).sort(), [...demos].sort());
for (const s of sessions) {
  assert(s.audio === 'running' && s.stopped && s.physicsDisposed !== false);
  assert.deepEqual(s.errors, []);
}
const sizes = get('sizes'),
  isolated = get('isolated'),
  startup = profile('startup');
assert(isolated.offline);
assert.equal(isolated.commit, cpu.commit);
assert.equal(sizes.length, 7);
assert.equal(isolated.projects.length, sizes.length);
for (const { name, bundle, dependencies, jsBytes, gzipBytes, brotliBytes } of sizes) {
  const load = startup.find((s) => s.name === name);
  const built = isolated.projects.find((s) => s.name === name);
  assert(load.ms > 0 && built.buildMs > 0);
  assert.deepEqual(load.errors, []);
  assert.deepEqual(built.errors, []);
  assert.equal(bundle.filter((b) => b.rapier).length, name === 'visual' ? 0 : 1);
  assert.equal(Object.hasOwn(dependencies, '@dimforge/rapier3d-compat'), name !== 'visual');
  assert(bundle.every((b) => b.sdk.every((m) => !['webgpu.js', 'assets.js'].includes(m))));
  for (const [field, total] of [
    ['raw', jsBytes],
    ['gzip', gzipBytes],
    ['brotli', brotliBytes],
  ])
    assert.equal(
      bundle.reduce((sum, c) => sum + c[field], 0),
      total,
    );
  for (const b of bundle)
    assert(
      load.resources.some((r) => r.file.endsWith('/' + b.file) && r.decodedBodySize === b.raw),
      name + ' missing ' + b.file,
    );
}
const matrix = get('chrome-matrix');
assert.equal(matrix.records.length, 39);
for (const row of matrix.records) {
  assert.equal(row.ticks, 240);
  assert.equal(row.droppedSeconds, 0);
  assert.equal(row.samples.length, 180);
  assert.equal(row.gpu.count, row.samples.filter((s) => s[2] !== null).length);
  assert.equal(row.error, 0);
  assert.deepEqual(row.errors, []);
}
const ref = 'docs/optimization/implementation/results/rtx-20261217/final/';
for (const name of ['macro', 'contact', 'wake', 'segments', 'orbital'])
  same(base + '/pocket/' + name + '.webp', ref + name + '.webp');
const before = JSON.parse(readFileSync(ref + 'chrome-latency.json', 'utf8'));
const after = get('pocket/chrome-latency');
for (const id of ['simple', 'break', 'spin', 'cut', 'slow']) {
  const rows = after.samples.filter((s) => s.id === id && !s.warmup);
  assert.equal(rows.length, 12);
  const expected = before.samples.find((s) => s.id === id).result;
  for (const r of rows) {
    assert.equal(r.result, expected);
    assert(
      r.start >= -0.2 &&
        r.start <= r.end &&
        r.end <= r.received + 0.2 &&
        r.received <= r.playback &&
        r.playback <= r.movement &&
        r.movement <= r.frame,
    );
  }
}
const entries = get('pocket/chrome-entries');
assert.deepEqual(entries.errors, []);
assert.equal(entries.reloaded, false);
assert.deepEqual(entries.preserved, [entries.atLoss, true, false, 0]);
assert.equal(entries.workerChecks.length, 3);
const game = get('pocket/chrome-core-1920');
assert.equal(game.cases.length, 6);
for (const c of game.cases) {
  assert.equal(c.error, 0);
  assert.equal(c.samples.length, game.frames * game.reps);
  assert.equal(c.stats.submitted, c.stats.drawn);
}
console.info('Verified SDK profiles, lifecycle, downloads, game digests, screenshots and timings.');

// Resolve local links relative to the document, including the numeric backlog anchors.
let links = 0;
for (const area of ['docs/ignite', 'docs/optimization/implementation']) {
  for (const file of readdirSync(area, { recursive: true }).filter((x) => x.endsWith('.md'))) {
    const path = resolve(area, file);
    const md = readFileSync(path, 'utf8');
    for (const [, raw] of md.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#|\/\/)/i.test(raw)) continue;
      const [item, fragment] = raw.split('#');
      const target = resolve(dirname(path), decodeURIComponent(item));
      assert(existsSync(target), file + ' -> ' + raw);
      if (fragment?.startsWith('ig-'))
        assert(readFileSync(target, 'utf8').includes('## ' + fragment.toUpperCase() + '\n'), raw);
      links++;
    }
  }
}
console.info('Local document links verified:', links);
