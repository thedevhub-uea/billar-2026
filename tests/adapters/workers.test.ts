import { afterEach, expect, it, vi } from 'vitest';

const text = 'data:text/javascript,export default "postMessage(1)"';
async function load(origin: string) {
  vi.resetModules();
  vi.stubGlobal('origin', origin);
  const made: unknown[][] = [];
  vi.stubGlobal(
    'Worker',
    class {
      constructor(...args: unknown[]) {
        made.push(args);
      }
    },
  );
  return { made, ...(await import('../../src/adapters/workers')) };
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it('starts sandboxed workers from their own text', async () => {
  const { prepareWorkers, spawnWorker, made } = await load('null');
  await prepareWorkers([text]);
  spawnWorker(text);
  expect(made).toEqual([['data:text/javascript;charset=utf-8,postMessage(1)']]);
});
it('keeps the URL on ordinary origins and when the text is missing', async () => {
  const plain = await load('https://game.test');
  await plain.prepareWorkers([text]);
  plain.spawnWorker(text);
  expect(plain.made).toEqual([[text, { type: 'module' }]]);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const missing = await load('null');
  await missing.prepareWorkers(['data:text/javascript,(']);
  missing.spawnWorker('/worker.js');
  expect(missing.made).toEqual([['/worker.js', { type: 'module' }]]);
  expect(warn).toHaveBeenCalledOnce();
});
