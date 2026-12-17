import { Terrain } from '@ignite/sdk';

const worker = self as unknown as DedicatedWorkerGlobalScope;
worker.onmessage = ({ data: { cells, seed } }: MessageEvent<{ cells: number; seed: number }>) => {
  const { heights } = new Terrain(cells, 32 / cells, Terrain.hills(seed));
  worker.postMessage(heights, [heights.buffer]);
};
