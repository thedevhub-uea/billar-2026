import { Prediction } from '@ignite/sdk/network';
const p = new Prediction(1);
const view = document.querySelector('canvas')!.getContext('2d')!;
view.canvas.width = 960;
view.canvas.height = 540;
let tick = 0;
function reset() {
  p.apply({
    type: 'snapshot',
    base: 0,
    tick: ++tick,
    ack: p.seq,
    removed: [],
    entities: [{ id: 1, x: 0, z: 0, vx: 0, vz: 0, angle: 0, score: 0 }],
  });
}
reset();
const timer = setInterval(() => {
  p.input(1, 0);
  if (p.seq % 20 === 0) reset();
  view.fillStyle = '#153046';
  view.fillRect(0, 0, 960, 540);
  view.fillStyle = '#ff9f60';
  view.fillRect(32 + 200 * p.entities.get(1)!.x, 230, 60, 60);
  view.font = '24px sans-serif';
  view.fillText('ACK ' + p.tick + '    Δ ' + p.corrections, 32, 90);
}, 1000 / 30);
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) clearInterval(timer);
});
