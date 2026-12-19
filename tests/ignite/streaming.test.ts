import { it, expect, vi } from 'vitest';
import { VisualStream } from '../../src/ignite/sdk/streaming';
it('drops stale work after teleport, commits near first and releases 100 scenes', async () => {
  const dispose = vi.fn(),
    drop = vi.fn(),
    mounted: string[] = [];
  const s = new VisualStream(
    2,
    async (key) => key,
    (key) => {
      mounted.push(key);
      return { dispose };
    },
    drop,
  );
  s.update(['stale']);
  await Promise.resolve();
  s.update([]);
  for (let i = 0; i < 100; i++) {
    s.update(['near', 'far', 'overflow']);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(s.commit(20, 1)).toBe(1);
    expect(s.pending).toBe(1);
    s.update([]);
  }
  s.dispose();
  expect(dispose).toHaveBeenCalledTimes(100);
  expect(mounted.every((x) => x === 'near')).toBe(true);
  expect(drop).toHaveBeenCalledTimes(101);
});
