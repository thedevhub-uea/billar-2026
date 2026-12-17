import { afterEach, expect, it, vi } from 'vitest';
import { browserPhysics } from '../../src/adapters/ignite/browser-physics';
import { gamePhysics } from '../../src/adapters/ignite/game-physics';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it('terminates obsolete work without synchronous retry and ignores a late reply', async () => {
  const workers: Fake[] = [];
  class Fake {
    constructor() {
      workers.push(this);
    }
    postMessage = vi.fn();
    terminate = vi.fn();
    onmessage = vi.fn();
  }
  vi.stubGlobal('Worker', Fake);
  vi.stubGlobal('window', { setTimeout, addEventListener: vi.fn() });
  const solve = vi.spyOn(gamePhysics, 'simulate');
  const port = browserPhysics();
  const rack = port.createRack('club', 'duel');
  const shot = { angle: 0, power: 0.1, spin: { x: 0, y: 0 } };
  const first = port.simulateAsync!(rack, shot);
  port.cancelSimulation!();
  const second = port.simulateAsync!(rack, shot);
  workers[0]!.onmessage({ data: { id: 1, result: null } });
  workers[1]!.onmessage({ data: { id: 2, result: { events: [], finalState: rack } } });
  await expect(first).rejects.toThrow();
  await expect(second).resolves.toEqual({ events: [], finalState: rack });
  expect(workers[0]!.terminate).toHaveBeenCalledOnce();
  expect(solve).not.toHaveBeenCalled();
});

it.each(['timeout', 'error', 'invalid', 'dispatch'])(
  'falls back exactly once after %s',
  async (failure) => {
    vi.useFakeTimers();
    try {
      const terminate = vi.fn();
      class Fake {
        terminate = terminate;
        onerror = vi.fn();
        onmessage = vi.fn();
        postMessage({ id }: { id: number }) {
          if (failure === 'dispatch') throw Error('clone');
          if (failure === 'invalid') this.onmessage({ data: { id } });
          if (failure === 'error') this.onerror();
        }
      }
      vi.stubGlobal('Worker', Fake);
      vi.stubGlobal('window', { setTimeout, addEventListener: vi.fn() });
      const state = gamePhysics.createRack('club', 'duel');
      const result = { events: [], finalState: state };
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const solve = vi.spyOn(gamePhysics, 'simulate').mockReturnValue(result);
      const job = browserPhysics().simulateAsync!(state, {
        angle: 0,
        power: 0.1,
        spin: { x: 0, y: 0 },
      });
      await vi.advanceTimersByTimeAsync(5100);
      await expect(job).resolves.toBe(result);
      expect(terminate).toHaveBeenCalledOnce();
      expect(solve).toHaveBeenCalledOnce();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  },
);
