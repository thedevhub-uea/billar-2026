import type { BoxSpec } from '@ignite/sdk/graphics';

/** The seed and block number determine both the skyline and the window pattern. */
export function buildings(index: number) {
  let seed = (index + 7919) >>> 0;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const boxes: BoxSpec[] = [];
  for (const sign of [-1, 1])
    for (let row = 0; row < 3; row++) {
      const h = 7 + Math.floor(rand() * 21),
        x = sign * (17 + 12 * row),
        z = index * 10;
      boxes.push({
        position: [x, h / 2, z],
        size: [8, h, 8],
        color: [0x344c6c, 0x39435e, 0x57627d][(index * index) % 3]!,
      });
      boxes.push({ position: [x, h + 0.35, z], size: [4, 0.7, 5], color: 0x344464 });
      for (let y = 2; y < h; y += 1.8)
        for (let k = -3; k <= 3; k += 1.5) {
          const color = rand() > 0.72 ? 0xffbd76 : rand() > 0.45 ? 0x638dad : 0x1e3049;
          boxes.push(
            { position: [x + 4.01 * -sign, y, z + k], size: [0.06, 0.92, 1.08], color },
            { position: [x + k, y, z + 4.01], size: [1.08, 0.92, 0.06], color },
          );
        }
    }
  return boxes;
}
