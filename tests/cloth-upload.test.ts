import { expect, it } from 'vitest';
import * as T from 'three';
import { ClothUpload } from '../src/reality/view/cloth-upload';
it('uploads ordered, bounded contiguous RGBA spans, including first and last rows', () => {
  const data = Float32Array.from({ length: 8 * 4 * 6 }, (_, i) => i);
  const calls: number[][] = [];
  const uploader = new ClothUpload({
    copyTextureToTexture(src, dst, region, offset) {
      const image = src.image as { data: Float32Array; height: number };
      expect(image.data.buffer).toBe(data.buffer);
      calls.push([offset!.y, image.height, image.data[0]!, image.data.at(-1)!]);
    },
  });
  const map = new T.DataTexture();
  uploader.send(map, data, 8, new Set([5, 2, 0, 3]));
  uploader.send(map, data, 8, new Set());
  expect(calls).toEqual([
    [0, 1, 0, 31],
    [2, 2, 64, 127],
    [5, 1, 160, 191],
  ]);
});
