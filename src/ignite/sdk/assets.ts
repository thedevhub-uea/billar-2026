import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LoadingManager } from 'three';
import { Resources } from './runtime.js';
import { disposeTree } from './graphics.js';

// A tiny sparse accessor can request an allocation much larger than the file.
// This bounds declared arrays, not texture decoding or the full scene graph.
function inspect(data: ArrayBuffer) {
  const view = new DataView(data);
  if (
    data.byteLength < 20 ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== data.byteLength ||
    view.getUint32(16, true) !== 0x4e4f534a
  )
    throw Error('Invalid GLB');
  const length = view.getUint32(12, true);
  if (!length || length % 4 || length > data.byteLength - 20) throw Error('Invalid GLB chunk');
  for (let offset = 20 + length; offset < data.byteLength;) {
    if (offset + 8 > data.byteLength) throw Error('Invalid GLB chunk');
    const size = view.getUint32(offset, true);
    if (
      size % 4 ||
      size > data.byteLength - offset - 8 ||
      view.getUint32(offset + 4, true) === 0x4e4f534a
    )
      throw Error('Invalid GLB chunk');
    offset += size + 8;
  }
  const header = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(data, 20, length)),
  );
  if (header?.asset?.version !== '2.0') throw Error('Unsupported asset');
  for (const list of [header.buffers, header.images, header.accessors])
    if (list !== undefined && !Array.isArray(list)) throw Error('Invalid GLB list');
  for (const list of [header.buffers, header.images])
    for (const entry of list ?? [])
      if (
        entry.uri !== undefined &&
        (typeof entry.uri !== 'string' || !entry.uri.startsWith('data:'))
      )
        throw Error('External reference');
  const components: Record<string, number> = {
    SCALAR: 1,
    VEC2: 2,
    VEC3: 3,
    VEC4: 4,
    MAT2: 4,
    MAT3: 9,
    MAT4: 16,
  };
  const bytes: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  let remaining = 128 * 1024 * 1024;
  for (const { count, type, componentType } of header.accessors ?? []) {
    if (
      !Number.isSafeInteger(count) ||
      count < 1 ||
      typeof type !== 'string' ||
      !Object.hasOwn(components, type) ||
      !Number.isInteger(componentType) ||
      !Object.hasOwn(bytes, componentType)
    )
      throw Error('Invalid accessor');
    remaining -= count * components[type]! * bytes[componentType]!;
    if (remaining < 0) throw RangeError('Accessor budget exceeded');
  }
}

/** Trusted local, self-contained GLB files only. Reject external references. */
export function models(limit = 32 * 1024 * 1024) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw RangeError('Invalid model budget');
  return new Resources(
    async (key, signal) => {
      const url = new URL(key, document.baseURI);
      if (
        !/^https?:$/.test(url.protocol) ||
        url.username ||
        url.password ||
        url.origin !== location.origin ||
        !url.pathname.endsWith('.glb')
      )
        throw Error('Expected local GLB');
      const response = await fetch(url, { signal, redirect: 'error' });
      if (
        !response.ok ||
        !response.body ||
        Number(response.headers.get('content-length')) > limit
      ) {
        await response.body?.cancel();
        throw Error('Cannot load model');
      }
      const reader = response.body.getReader(),
        chunks: Uint8Array<ArrayBuffer>[] = [];
      let size = 0;
      for (;;) {
        signal.throwIfAborted();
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
      signal.throwIfAborted();
      inspect(data);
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
