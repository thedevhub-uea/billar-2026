import { Stage } from '@ignite/sdk/graphics';
import { AdvancedRenderer } from '@ignite/sdk/rendering';
import { Profiler, QualityManager } from '@ignite/sdk/performance';
const stage = new Stage(document.querySelector('canvas')!);
const profiler = new Profiler(),
  quality = new QualityManager(60);
const pipeline = new AdvancedRenderer(stage, { effects: ['ao', 'fxaa'] }, profiler);
const cube = stage.box([0, 1, 0], [2, 2, 2], 0xf76f48);
const trim = stage.box([1, 1, 1], [0.6, 0.6, 0.6], 0x2c8ab3, cube);
let start = performance.now(),
  interval = 0;
stage.on('input', () => {
  const t = performance.now();
  interval = t - start;
  start = t;
});
stage.on('animation', (dt) => (cube.rotation.y += dt));
stage.on('maintenance', () => {
  const change = quality.sample({
    frame: interval,
    cpu: performance.now() - start,
    gpu: pipeline.gpuMs,
  });
  if (change === 'scale') stage.setScale(quality.levels.scale);
  trim.visible = quality.levels.detail > 0.5;
});
stage.start();
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) stage.dispose();
});
