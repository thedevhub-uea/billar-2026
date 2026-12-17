import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import assert from 'node:assert/strict';
const [folder = 'docs/optimization/implementation/results', name = 'chrome-core-1280'] =
  process.argv.slice(2);
const [b, c] = ['B', 'C'].map((stage) =>
  JSON.parse(readFileSync(join(folder, stage, name + '.json'), 'utf8')),
);
for (const k of [
  'arch', 'driver', 'rendering', 'harness',
  'cpu',
  'os',
  'renderer',
  'version',
  'channel',
  'width',
  'height',
  'dpr',
  'reps',
  'frames',
  'warm',
  'list',
  'headless',
  'three',
])
  assert.deepEqual(b[k], c[k], k);
const rows = [
  'stage,case,fps,frame50,frame90,frame95,frame99,cpu50,cpu95,gpu50,gpu95,plan50,plan95,draws,triangles,submitted,shadowDraws,postDraws,particles,bufferBytes,geometries,textures,programs,fieldBytes',
];
for (const [i, x] of b.cases.entries()) {
  const y = c.cases[i];
  for (const k of [
    'id',
    'framebuffer',
    'profile',
    'target',
    'camera',
    'hz',
    'mode',
    'density',
    'segments',
    'shadow',
  ])
    assert.deepEqual(x[k], y[k], x.id + ' ' + k);
  for (const [stage, r] of [
    ['B', x],
    ['C', y],
  ]) {
    assert.equal(r.error, 0);
    assert.equal(r.frame.at(-1), b.reps * b.frames);
    assert.equal(r.stats.drawn, r.stats.submitted);
    rows.push(
      [
        stage,
        r.id,
        r.fps,
        ...r.frame.slice(0, 4),
        r.cpu[0],
        r.cpu[2],
        r.gpu?.[0],
        r.gpu?.[2],
        r.plan[0],
        r.plan[2],
        r.info.calls,
        r.info.triangles,
        r.stats.submitted,
        r.passes.shadow?.calls ?? 0,
        r.passes.post?.calls ?? 0,
        r.particles,
        r.totals.bufferBytes,
        r.info.geometries,
        r.info.textures,
        r.info.programs,
        r.cloth[0],
      ].join(','),
    );
  }
  console.info(
    x.id,
    'P95 ms',
    x.frame[2],
    y.frame[2],
    'change %',
    ((y.frame[2] / x.frame[2] - 1) * 100).toFixed(1),
  );
}
assert.deepEqual(
  b.cases.map((x) => x.id),
  b.list,
);
writeFileSync(join(folder, name + '.csv'), rows.join('\n') + '\n');
