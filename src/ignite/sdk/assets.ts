import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LoadingManager } from 'three';
import { Resources } from './runtime.js';
import { disposeTree } from './graphics.js';

/** Trusted local, self-contained GLB files only. Reject external references. */
export function models(limit = 32 * 1024 * 1024) {
  return new Resources(
    async (key, signal) => {
      const url = new URL(key, document.baseURI);
      if (url.origin !== location.origin || !url.pathname.endsWith('.glb'))
        throw Error('Expected local GLB');
      const response = await fetch(url, { signal, redirect: 'error' });
      if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit)
        throw Error('Cannot load model');
      const reader = response.body.getReader(),
        chunks: Uint8Array<ArrayBuffer>[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > limit) {
          await reader.cancel();
          throw RangeError('Model exceeds budget');
        }
        chunks.push(value);
      }
      const data = await new Blob(chunks).arrayBuffer();
      if (new DataView(data).getUint32(0, true) !== 0x46546c67) throw Error('Invalid GLB');
      const manager = new LoadingManager();
      manager.setURLModifier((path) => {
        if (!path.startsWith('blob:') && !path.startsWith('data:'))
          throw Error('External reference');
        return path;
      });
      return new GLTFLoader(manager).parseAsync(data, '');
    },
    (model) => {
      for (const scene of model.scenes) disposeTree(scene);
    },
  );
}
