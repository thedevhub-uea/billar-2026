import { Stage, Three } from '@ignite/sdk/graphics';
import { AdvancedRenderer } from '@ignite/sdk/rendering';
const stage = new Stage(document.querySelector('canvas')!, { quality: 'medium' });
stage.box([0, -0.25, 0], [12, 0.5, 12], 0x143352);
const cube = stage.box([0, 1.1, 0], [2, 2, 2], 0x5181ac);
const lamp = new Three.PointLight(0xff912e, 80, 10);
lamp.position.set(1, 2, 2);
stage.scene.add(lamp);
new AdvancedRenderer(stage, { effects: ['ao', 'bloom', 'fxaa'] });
stage.on('animation', (dt) => (cube.rotation.y += dt));
stage.start();
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) stage.dispose();
});
