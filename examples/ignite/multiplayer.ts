import { Session } from '@ignite/sdk/network';
const s = new Session('ws://' + location.host + '/sync', { room: 'demo' });
const canvas = document.querySelector('canvas')!;
canvas.width = 960;
canvas.height = 540;
const ctx = canvas.getContext('2d')!;
const keys = new Set<string>();
window.onkeydown = (e) => keys.add(e.code);
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => keys.clear();
s.connect();
const timer = setInterval(() => {
  s.input(
    Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
    Number(keys.has('KeyS')) - Number(keys.has('KeyW')),
  );
  ctx.fillStyle = '#152539';
  ctx.fillRect(0, 0, 960, 540);
  const p = s.prediction;
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText('WASD    ' + s.status + '    ' + Math.round(s.rtt) + ' ms', 28, 44);
  if (!p) return;
  const me = p.entities.get(p.id);
  if (!me) return;
  for (const id of p.entities.keys()) {
    const point = s.sample(id)!;
    ctx.fillStyle = id === p.id ? '#ff8b57' : '#63d5dd';
    ctx.fillRect(464 + 20 * point.x, 254 + 20 * point.z, 26, 26);
  }
}, 1000 / 30);
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) {
    clearInterval(timer);
    s.dispose(true);
  }
});
