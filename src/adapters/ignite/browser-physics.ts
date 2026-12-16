import type { PhysicsPort } from '../../engine/ports';
import type { ShotResult } from '@shared';
import { gamePhysics } from './game-physics';

// One warm worker per document. Only the authoritative solver runs here.
export function browserPhysics(): PhysicsPort {
  if (typeof Worker === 'undefined') return gamePhysics;
  let worker: Worker;
  try {
    worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return gamePhysics;
  }
  let serial = 0;
  let failed = false;
  let pending:
    | {
        id: number;
        resolve: (result: ShotResult) => void;
        reject: (reason: Error) => void;
        timer: number;
      }
    | undefined;
  function stop() {
    failed = true;
    worker.terminate();
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error('Solver worker unavailable'));
      pending = undefined;
    }
  }
  worker.onmessage = ({ data }: MessageEvent<{ id: number; result: ShotResult }>) => {
    if (!pending || data.id !== pending.id) return;
    clearTimeout(pending.timer);
    pending.resolve(data.result);
    pending = undefined;
  };
  worker.onerror = worker.onmessageerror = stop;
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) stop();
  });
  return {
    ...gamePhysics,
    async simulateAsync(state, shot) {
      if (pending) stop();
      if (!failed) {
        try {
          return await new Promise<ShotResult>((resolve, reject) => {
            const id = ++serial;
            pending = { id, resolve, reject, timer: window.setTimeout(stop, 5000) };
            worker.postMessage({ state, shot, id });
          });
        } catch (error) {
          stop();
          console.warn('Using synchronous shot solver', error);
        }
      }
      return gamePhysics.simulate(state, shot);
    },
  };
}
