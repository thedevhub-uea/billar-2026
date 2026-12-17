import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('./results/rtx-20261217/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dir));
const json = (p) => JSON.parse(read(p));
for (const file of readdirSync(dir, { recursive: true })) {
  if (!file.endsWith('.json')) continue;
  const r = json(file.replaceAll('\\', '/'));
  assert.match(r.commit, /^[a-f0-9]{40}$/);
  if (!r.cases) continue;
  assert.deepEqual(
    r.cases.map((c) => c.id),
    r.list,
  );
  for (const c of r.cases) {
    if (!c.frame) continue;
    assert.equal(c.frame.at(-1), r.reps * r.frames);
    assert.equal(c.samples.length, r.reps * r.frames);
    assert.equal(c.stats.submitted, c.stats.drawn);
    assert.equal(c.error, 0);
  }
}
const latency = json('final/chrome-latency.json');
for (const id of ['simple', 'break', 'spin', 'cut', 'slow']) {
  const rows = latency.samples.filter((s) => s.id === id && !s.warmup);
  assert.equal(rows.length, 12);
  assert.equal(new Set(rows.map((s) => s.result)).size, 1);
  for (const s of rows) {
    assert(s.start >= -0.2 && s.end >= s.start && s.received + 0.2 >= s.end);
    assert(s.frame >= s.movement && s.movement >= s.playback && s.playback >= s.received);
  }
}
const checks = json('rows/firefox-rows-1280.json').cases.flatMap((c) => c.checks);
assert.equal(new Set(checks.map((s) => s.pixels)).size, 1);
for (const s of checks) {
  assert.equal(s.cpu, s.gpu);
  assert.equal(s.error, 0);
}
for (const name of ['macro', 'contact', 'wake', 'segments', 'orbital']) {
  assert(read('before/' + name + '.webp').equals(read('final/' + name + '.webp')));
}
const app = json('final/chrome-entries.json');
assert.deepEqual(app.errors, []);
assert.equal(app.workerChecks.length, 3);
assert.equal(app.reloaded, false);
assert.deepEqual(app.preserved, [app.atLoss, true, false, 0]);
console.info(
  'RTX samples, complete frames, shot ordering, transfer hashes, captures and context recovery passed.',
);
const cycles = json('remount/chrome-remount-960.json').cases[0].cycles;
assert.equal(cycles.length, 100);
assert.equal(new Set(cycles.map((c) => [c.geometries, c.textures, c.programs].join('/'))).size, 1);
const soak = json('endurance/chrome-endurance-1280.json').cases[0].cycles;
assert.equal(soak.length, 240);
assert(soak.at(-1).elapsed >= 3600000);
for (const [i, cycle] of soak.entries()) {
  assert(cycle.elapsed >= (i + 1) * 15000);
  assert(cycle.interval.at(-1) > 0);
  assert(cycle.geometries > 0 && cycle.textures > 0 && cycle.programs > 0);
}
const families = json('endurance/chrome-families-1920.json').cases;
assert.equal(families.length, 30);
for (const family of ['coins', 'chips', 'confetti', 'sparks', 'smoke']) {
  for (const n of [1000, 5000, 10000, 25000, 50000, 100000]) {
    const row = families.find((sample) => sample.id === family + n);
    assert.equal(row.effects[family], n);
    assert.equal(row.error, 0);
  }
}
console.info('One hour and all thirty analytical effect levels verified.');
