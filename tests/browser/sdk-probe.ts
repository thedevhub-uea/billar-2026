import { createRenderer, integrate } from '@ignite/sdk/webgpu';
import { Stage, Three as T, profiles, type Quality } from '@ignite/sdk/graphics';
import { Terrain } from '@ignite/sdk';
import { models } from '@ignite/sdk/assets';

async function verify() {
  const cache = models();
  const lease = cache.acquire('./marker.glb');
  const glb = await lease.value;
  if (glb.scene.getObjectByName('marker')?.position.y !== 2) throw Error('GLB import');
  lease.release();
  cache.dispose();
  const canvas = document.querySelector('canvas')!;
  const soak = new URLSearchParams(location.search).has('soak');
  const lifecycle = [];
  if (soak) {
    const baseline = [canvas.clientWidth, canvas.clientHeight];
    const unsized = new Stage(canvas, { quality: 'minimal' });
    unsized.setScale(1.5);
    unsized.setScale(0.65);
    const cancel = unsized.pass('probe', () => {});
    cancel();
    const remove = unsized.pass('probe', () => {});
    if (cancel() || !remove()) throw Error('A stale disposer removed another pass');
    unsized.dispose();
    if (canvas.clientWidth !== baseline[0] || canvas.clientHeight !== baseline[1])
      throw Error(
        'Unstable intrinsic canvas size ' +
          baseline +
          ' -> ' +
          canvas.clientWidth +
          'x' +
          canvas.clientHeight,
      );
  }
  canvas.style.width = '640px';
  canvas.style.height = '360px';
  const qualities = Object.keys(profiles) as Quality[];
  for (let i = 0; i < (soak ? 100 : 3); i++) {
    const quality = soak && i < qualities.length ? qualities[i]! : 'minimal';
    const stage = new Stage(canvas, { quality });
    const box = stage.box([0, 0, 0], [1, 1, 1], 0xffcc00);
    stage.advance(1 / 60);
    if (!stage.renderer.info.render.calls) throw Error('Empty frame');
    const r = stage.renderer;
    const gl = r.getContext();
    const restore = soak && i < qualities.length;
    if (restore) {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) throw Error('Context loss extension absent');
      const event = (name: string) =>
        new Promise<void>((resolve) =>
          canvas.addEventListener(name, () => resolve(), { once: true }),
        );
      const lost = event('webglcontextlost');
      ext.loseContext();
      await lost;
      await new Promise((resolve) => setTimeout(resolve, 100));
      const restored = event('webglcontextrestored');
      ext.restoreContext();
      await restored;
      stage.advance(1 / 60);
      if (
        !r.info.render.calls ||
        gl.isContextLost() ||
        Boolean(stage.scene.environment) !== profiles[quality].environment
      )
        throw Error('Stage restoration failed');
    }
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    const ratio = Math.min(devicePixelRatio, profiles[quality].ratio);
    if (
      gl.drawingBufferWidth !== Math.floor(640 * ratio) ||
      gl.drawingBufferHeight !== Math.floor(360 * ratio)
    )
      throw Error(
        'Unexpected framebuffer size ' +
          quality +
          ' ' +
          gl.drawingBufferWidth +
          'x' +
          gl.drawingBufferHeight,
      );
    lifecycle.push({
      quality,
      restore,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      ...r.info.memory,
      programs: r.info.programs?.length,
      heap: heap?.usedJSHeapSize ?? null,
    });
    let released = 0;
    box.geometry.addEventListener('dispose', () => released++);
    box.material.addEventListener('dispose', () => released++);
    box.removeFromParent();
    stage.dispose();
    stage.dispose();
    if (released !== 2) throw Error('Detached box resources were not released exactly once');
  }
  if (soak) {
    document.body.dataset.lifecycle = JSON.stringify(lifecycle);
    return;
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
async function compareTiles() {
  const start = performance.now();
  const worker = new Worker(new URL('./terrain-worker.ts', import.meta.url), { type: 'module' });
  const results = [];
  try {
    const tile = (cells: number, seed: number) =>
      new Promise<Float32Array>((resolve, reject) => {
        worker.onmessage = (e) => resolve(e.data);
        worker.onerror = (e) => reject(Error(e.message));
        worker.postMessage({ cells, seed });
      });
    await tile(16, 0);
    const cold = performance.now() - start;
    for (const cells of [16, 64, 128]) {
      const raw = [];
      for (let i = -5; i < 40; i++) {
        const now = performance.now();
        const local = new Terrain(cells, 32 / cells, Terrain.hills(100 + i)).heights;
        const split = performance.now();
        const remote = await tile(cells, 100 + i);
        const end = performance.now();
        if (remote.length !== local.length || !local.every((v, n) => v === remote[n]))
          throw Error('Tile mismatch');
        if (i >= 0) raw.push({ main: split - now, roundtrip: end - split });
      }
      results.push({ cells, raw });
    }
    document.body.dataset.tiles = JSON.stringify({ results, cold });
  } finally {
    worker.terminate();
  }
}
void (new URLSearchParams(location.search).has('tiles') ? compareTiles() : verify()).catch((e) => {
  document.body.dataset.error = String(e);
});
