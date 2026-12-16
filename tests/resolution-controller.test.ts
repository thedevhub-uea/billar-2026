import { it, expect } from 'vitest';
import { ResolutionController } from '../src/reality/resolution-controller';
it('ignores vsync, CPU pressure and absent queries, lowers gradually and recovers slowly', () => {
  const controller = new ResolutionController();
  function run(frames: number, ms: number, cpu: number, gpu: number) {
    let factor = 1;
    while (frames--) factor = controller.sample(ms, cpu, gpu);
    return factor;
  }
  expect(run(180, 33, 3, 8)).toBe(1);
  expect(run(180, 33, 25, 18)).toBe(1);
  expect(run(180, 33, 2, 0)).toBe(1);
  expect(run(90, 25, 5, 21)).toBe(0.95);
  expect(run(359, 16, 4, 9)).toBe(0.95);
  expect(run(1, 16, 4, 9)).toBe(1);
  expect(run(1800, 26, 4, 21)).toBe(0.75);
  expect(controller.reset()).toBe(1);
});
