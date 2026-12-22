import { Stage, Three } from '@ignite/sdk/graphics';
import { VisualStream } from '@ignite/sdk/performance';
const s = new Stage(document.querySelector('canvas')!);
const stream = s.own(
  new VisualStream(
    9,
    async (key) => Number(key),
    (key, n) => {
      const group = new Three.Group();
      group.name = key;
      s.scene.add(group);
      s.box([n * 4, 0, 0], [3, 2, 2], 0x34a6c2, group);
      return { dispose: () => group.removeFromParent() };
    },
    () => {},
  ),
);
let center = Infinity;
s.on('late', () => {
  const x = s.tick / 30,
    n = Math.round(x / 4);
  if (n !== center) {
    center = n;
    stream.update([0, 1, -1, 2, -2, 3, -3, 4, -4].map((i) => String(n + i)));
  }
  stream.commit(2, 1);
  s.camera.position.set(x, 5, 9);
  s.camera.lookAt(x, 0, 0);
});
s.start();
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) s.dispose();
});
