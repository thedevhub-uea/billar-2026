import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { models } from '../../src/ignite/sdk/assets';

function binary(extra: object = {}) {
  const json = JSON.stringify({ asset: { version: '2.0' }, scenes: [{ nodes: [] }], ...extra });
  const payload = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4));
  const data = new Uint8Array(20 + payload.length);
  const view = new DataView(data.buffer);
  [0x46546c67, 2, data.length, payload.length, 0x4e4f534a].forEach((value, i) =>
    view.setUint32(4 * i, value, true),
  );
  data.set(payload, 20);
  return data;
}

const request = vi.fn<typeof fetch>();
beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('location', { origin: 'https://local.test' });
  vi.stubGlobal('document', { baseURI: 'https://local.test/scene/' });
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

test('bounds trusted local models before fetching', async () => {
  for (const n of [0, -1, 1.5, Infinity, NaN]) expect(() => models(n)).toThrow(RangeError);
  const cache = models();
  for (const url of [
    '//elsewhere.test/scene.glb',
    'https://user@local.test/a.glb',
    'blob:https://local.test/a.glb',
    'scene.gltf',
  ])
    await expect(cache.acquire(url).value).rejects.toThrow('Expected local GLB');
  expect(request).not.toHaveBeenCalled();
  cache.dispose();
});

test('rejects short headers, external resources and sparse expansion before parsing, then retries', async () => {
  const length = binary();
  new DataView(length.buffer).setUint32(12, 0xffffffff, true);
  const duplicate = binary();
  new DataView(duplicate.buffer).setUint32(12, 4, true);
  for (const data of [
    new Uint8Array(8),
    length,
    duplicate,
    binary({ buffers: [{ uri: 'model.bin' }] }),
    binary({ images: [{ uri: 'blob:https://local.test/id' }] }),
    binary({ accessors: [{ componentType: 5126, type: 'MAT4', count: 3_000_000 }] }),
    binary({ accessors: [{ componentType: 5126, type: 'constructor', count: 1 }] }),
  ])
    request.mockResolvedValueOnce(new Response(data));
  const cache = models();
  for (let i = 0; i < 7; i++) await expect(cache.acquire('test.glb').value).rejects.toThrow();
  request.mockResolvedValueOnce(new Response(binary()));
  const handle = cache.acquire('test.glb');
  expect((await handle.value).scenes).toHaveLength(1);
  expect(request.mock.calls[0]?.[1]?.redirect).toBe('error');
  handle.release();
  cache.dispose();
});

test('cancels the body on announced and streamed overflow', async () => {
  const cache = models(64);
  for (const declared of [true, false]) {
    const cancel = vi.fn();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(65));
      },
      cancel,
    });
    request.mockResolvedValueOnce(
      new Response(body, declared ? { headers: { 'content-length': '65' } } : {}),
    );
    await expect(cache.acquire('large.glb').value).rejects.toThrow();
    expect(cancel).toHaveBeenCalledOnce();
  }
  cache.dispose();
});

test('only the final release aborts a shared pending request', async () => {
  const cache = models();
  request.mockResolvedValueOnce(new Response(binary()));
  const a = cache.acquire('mesh.glb'),
    b = cache.acquire('mesh.glb');
  const signal = request.mock.calls[0]![1]!.signal!;
  a.release();
  expect(signal.aborted).toBe(false);
  b.release();
  expect(signal.aborted).toBe(true);
  await expect(a.value).rejects.toHaveProperty('name', 'AbortError');
  cache.dispose();
});
