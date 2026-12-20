import { Stage } from '@ignite/sdk/graphics';
import { Profiler } from '@ignite/sdk/performance';
const stage = new Stage(document.querySelector('canvas')!);
const meter = document.body.appendChild(document.createElement('pre'));
meter.style.cssText = 'position:fixed;left:1em;top:1em';
const profiler = new Profiler(180, { 'cpu.render': 4 });
profiler.attach(stage);
const cube = stage.box([0, 0, 0], [2, 2, 2], 0xff6327);
stage.on('animation', (dt) => (cube.rotation.y += dt));
stage.on('maintenance', () => {
  if (stage.tick % 30 === 0)
    meter.textContent = profiler
      .report()
      .map((p) => p.name + ' p95 ' + p.p95.toFixed(2) + ' ms')
      .join('\n');
});
stage.start();
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) stage.dispose();
});
