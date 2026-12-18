import { Stage } from '@ignite/sdk/graphics';
import { PhysicsScene } from '@ignite/sdk/game';

const stage = new Stage(document.querySelector('canvas')!);
const game = await PhysicsScene.create(stage);
game.block([0, -0.25, 0], [12, 0.5, 12], 0x275a94);
const cube = game.block([0, 5, 0], [1, 1, 1], 0xff7733, { kind: 'dynamic', bounce: 0.6 });
stage.use((clock) => {
  const lift = () => cube.body.applyImpulse({ x: 0, y: 6, z: 0 }, true);
  return clock.after(2, lift);
});
stage.start();
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) stage.dispose();
});
