import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
const confirmedCommit = '6ddcc913711fdc64bdf9e4444e5505c6b1d56825';
function confirm(name) {
  const result = get('confirm/' + name);
  assert.equal(result.commit, confirmedCommit);
  return result;
}
function checkTravel(trip, seconds) {
  assert.deepEqual(trip.errors, []);
  assert.equal(trip.seconds, seconds);
  assert.equal(trip.cycles.length, seconds / 15);
  assert.equal(trip.quality, 'medium');
  let elapsed = 0;
  for (const [i, c] of trip.cycles.entries()) {
    const forward = i % 6 < 3;
    assert.equal(c.key, forward ? 'w' : 's');
    assert((c.endZ - c.startZ) * (forward ? -1 : 1) > 25);
    assert(c.ticks > 0 && c.frames > 0 && c.duration > 0 && c.droppedSeconds === 0);
    assert(c.maxBodies <= 180 && c.maxGeometries <= 150 && c.maxCalls > 0);
    assert(c.transitions > 0 && c.maxTransitionInterval > 0 && c.maxTransitionInterval <= c.ms[4]);
    assert(
      c.ms.length === 5 && c.ms.every((t, j) => Number.isFinite(t) && t >= (c.ms[j - 1] ?? 0)),
    );
    assert.equal(c.scale, i % 6 === 4 ? 0.8 : 1);
    assert.deepEqual(c.framebuffer, [1920 * c.scale, 1080 * c.scale]);
    assert(Math.abs(c.fps - (1000 * c.frames) / c.duration) < 1e-6);
    elapsed += c.duration;
    assert.equal(c.elapsed, elapsed);
  }
  assert(elapsed >= seconds * 1000 && elapsed < seconds * 1000 + 100);
}
const hour = get('city-hour');
assert.equal(hour.commit, 'cc952939673bbdff2d558a31b503196dc2be8713');
checkTravel(hour, 3600);
checkTravel(confirm('travel'), 60);
for (const [n, frames, crossings] of [
  [60, 128858, 1039],
  [120, 258131, 2084],
  [240, 497820, 4172],
]) {
  const chunk = hour.cycles.slice(0, n);
  assert.equal(
    chunk.reduce((sum, c) => sum + c.frames, 0),
    frames,
  );
  assert.equal(
    chunk.reduce((sum, c) => sum + c.transitions, 0),
    crossings,
  );
}
assert.equal(hour.cycles.filter((c) => c.fps < 60).length, 5);
for (const [file, count, seconds] of [
  ['recovery', 5, 30],
  ['recovery-short', 10, 10],
]) {
  const recovery = confirm(file);
  assert.equal(
    recovery.harness,
    createHash('sha256')
      .update(readFileSync('scripts/ignite-city-recovery.mjs', 'utf8').replaceAll('\r\n', '\n'))
      .digest('hex'),
  );
  assert.deepEqual(recovery.errors, []);
  assert.equal(recovery.runs.length, count);
  assert.equal(recovery.restMs, 5000);
  assert.equal(recovery.seconds, seconds);
  for (const run of recovery.runs) {
    assert.deepEqual(run.framebuffer, [1920, 1080]);
    assert(
      run.distance > (seconds === 30 ? 600 : 100) &&
        run.dropped === 0 &&
        run.ticks >= seconds * 60 - 1,
    );
    assert(run.intervals.every((t) => Number.isFinite(t) && t > 0));
    assert(run.intervals.reduce((sum, t) => sum + t, 0) >= recovery.seconds * 1000);
    assert(run.events.some((e) => e.added) && run.events.some((e) => e.removed));
    assert(
      run.events.every(
        (e, i) => e.index > (run.events[i - 1]?.index ?? 0) && e.index < run.intervals.length,
      ),
    );
    assert(run.resources.length >= seconds - 1);
    assert(
      run.resources.every(
        (s) => s.bodies > 0 && s.bodies <= 180 && s.geometries > 0 && s.materials > 0,
      ),
    );
    for (const sample of [run.live, run.rest]) {
      assert(sample.processes > 0 && sample.privateBytes > 0);
      assert(sample.dedicated > 0 && sample.shared > 0);
    }
  }
}
const matrix = get('chrome-matrix');
assert.equal(matrix.records.length, 39);
const repeat = confirm('chrome-demos');
assert.deepEqual(repeat.records.map((r) => r.name).sort(), [...demos].sort());
for (const row of [...matrix.records, ...repeat.records]) {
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
for (const after of [get('pocket/chrome-latency'), confirm('chrome-latency')]) {
  for (const id of ['simple', 'break', 'spin', 'cut', 'slow']) {
    const rows = after.samples.filter((s) => s.id === id && !s.warmup);
    assert.equal(rows.length, 12);
    const times = rows.map((r) => r.frame).sort((a, b) => a - b);
    assert.deepEqual(
      after.summary[id].frame,
      after.percentiles.map((p) => times[Math.ceil((times.length * p) / 100) - 1]),
    );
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
}
const entries = get('pocket/chrome-entries');
assert.deepEqual(entries.errors, []);
assert.equal(entries.reloaded, false);
assert.deepEqual(entries.preserved, [entries.atLoss, true, false, 0]);
assert.equal(entries.workerChecks.length, 3);
for (const game of [get('pocket/chrome-core-1920'), confirm('chrome-core-1920')]) {
  assert.equal(game.cases.length, 6);
  for (const c of game.cases) {
    assert.equal(c.error, 0);
    assert.equal(c.samples.length, game.frames * game.reps);
    assert.equal(c.stats.submitted, c.stats.drawn);
  }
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
