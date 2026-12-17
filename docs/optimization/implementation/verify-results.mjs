import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (file) => readFileSync(new URL('./results/' + file, import.meta.url));
const json = (file) => JSON.parse(read(file + '.json'));
const solver = (folder) =>
  json(folder + '/chrome-cpu-1280').cases[0].cases.map((c) => [
    c.mode,
    c.digests,
    c.events,
    c.tick,
    c.playback.map((p) => [p.fps, p.hash, p.maxXZ]),
  ]);
const visuals = (folder) => json(folder + '/chrome-visual-1280').cases[0];
for (const folder of ['C', 'ignite']) {
  assert.deepEqual(solver(folder), solver('B'));
  for (const key of ['pan', 'temporal']) assert.deepEqual(visuals(folder)[key], visuals('B')[key]);
  for (const key of ['macro', 'contact', 'wake', 'segments'])
    assert(read('B/' + key + '.webp').equals(read(folder + '/' + key + '.webp')), key);
}
for (const browser of ['chrome', 'firefox']) {
  const rows = json('ignite/' + browser + '-rows-960').cases;
  assert.deepEqual(
    rows.map((x) => x.id),
    ['bands', 'native'],
  );
  assert.deepEqual(rows[0].bytes, rows[1].bytes);
  for (const row of rows) {
    assert.equal(row.checks.length, 3);
    for (const check of row.checks) {
      assert.equal(check.error, 0);
      assert.equal(check.cpu, check.gpu);
      assert.equal(check.pixels, rows[0].checks[0].pixels);
    }
  }
}
const entries = json('final/chrome-entries');
assert.deepEqual(entries.errors, []);
assert(entries.missing.every(([status, path]) => status === 404 && path === '/api/v1/auth/csrf'));
assert.equal(entries.workerChecks.length, 3);
assert.equal(entries.reloaded, false);
assert.deepEqual(entries.preserved, [entries.atLoss, true, false, 0]);
const cycles = json('C/chrome-soak-960').cases[0].cycles;
assert.equal(cycles.length, 8);
for (const c of cycles) {
  assert.equal(c.error, 0);
  for (const key of ['geometries', 'textures', 'programs']) assert.equal(c[key], cycles[0][key]);
}
console.info('Solver, playback, visual samples, transfers, restore and soak evidence verified.');
