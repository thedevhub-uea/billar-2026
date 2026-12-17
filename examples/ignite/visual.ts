import { Stage } from '@ignite/sdk/graphics';

const stage = new Stage(document.querySelector('canvas')!);
const box = stage.box([0, 0, 0], [1, 1, 1], 0x28b2bf);
stage.camera.position.set(1, 1, 3);
stage.camera.lookAt(box.position);
stage.on('animation', (elapsed) => (box.rotation.y += elapsed));
stage.start();
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) stage.dispose();
});
