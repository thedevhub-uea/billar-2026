import { createRenderer, integrate } from '@ignite/sdk/webgpu';
import { Stage, Three as T } from '@ignite/sdk/graphics';
import { models } from '@ignite/sdk/assets';

async function verify() {
  const cache = models();
  const lease = cache.acquire('./marker.glb');
  const glb = await lease.value;
  if (glb.scene.getObjectByName('marker')?.position.y !== 2) throw Error('GLB import');
  lease.release();
  cache.dispose();
  const canvas = document.querySelector('canvas')!;
  for (let i = 0; i < 3; i++) {
    const stage = new Stage(canvas, { quality: 'minimal' });
    const box = stage.box([0, 0, 0], [1, 1, 1], 0xffcc00);
    stage.advance(1 / 60);
    if (!stage.renderer.info.render.calls) throw Error('Empty frame');
    let released = 0;
    box.geometry.addEventListener('dispose', () => released++);
    box.material.addEventListener('dispose', () => released++);
    box.removeFromParent();
    stage.dispose();
    stage.dispose();
    if (released !== 2) throw Error('Detached box resources were not released exactly once');
  }
  const { renderer, backend } = await createRenderer(document.createElement('canvas'));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  camera.position.z = 3;
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xffdd66 }));
  scene.add(mesh);
  renderer.render(scene, camera);
  if (renderer.info.render.calls < 1) throw Error('Backend failed to draw');
  mesh.geometry.dispose();
  mesh.material.dispose();
  renderer.dispose();
  const sample = Float32Array.from({ length: 8 * 137 }, (_, i) => i % 17);
  const cpu = await integrate(sample, 0.25, 'cpu');
  const actual = await integrate(sample, 0.25);
  if (!cpu.out.every((v, i) => v === actual.out[i])) throw Error('Compute mismatch');
  document.body.dataset.result = backend + '/' + actual.backend;
}
void verify().catch((e) => {
  document.body.dataset.error = String(e);
});
