import type { PhysicsPort } from '../../engine/ports';
import type { ShotResult } from '@shared';
import { spawnWorker } from '../workers';
import solverUrl from './solver.worker.ts?worker&url';
import { gamePhysics } from './game-physics';

class Cancelled extends Error {}

// One worker for the document. Restoration cancels obsolete computation without
// retrying it on the main thread. Only transport failures trigger a fallback.
export function browserPhysics(
  timing?: (start: number, end: number, received: number) => void,
): PhysicsPort {
  if (typeof Worker === 'undefined') return gamePhysics;
  let worker: Worker | undefined;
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
  const stop = (reason: Error) => {
    worker?.terminate();
    worker = undefined;
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(reason);
      pending = undefined;
    }
  };
  const cancelSimulation = () => {
    if (pending) stop(new Cancelled());
  };
  function start() {
    try {
      const current = spawnWorker(solverUrl);
      worker = current;
      current.onmessage = ({
        data,
      }: MessageEvent<{ id: number; result: ShotResult; start: number; end: number }>) => {
        if (!pending || current !== worker || data?.id !== pending.id) return;
        if (!data.result?.finalState || !Array.isArray(data.result.events)) {
          failed = true;
          stop(new Error('Invalid solver response'));
          return;
        }
        clearTimeout(pending.timer);
        pending.resolve(data.result);
        pending = undefined;
        timing?.(
          data.start - performance.timeOrigin,
          data.end - performance.timeOrigin,
          performance.now(),
        );
      };
      current.onerror = current.onmessageerror = () => {
        if (current !== worker) return;
        failed = true;
        stop(new Error('Solver worker unavailable'));
      };
    } catch {
      failed = true;
    }
  }
  start();
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) stop(new Cancelled());
  });
  return {
    ...gamePhysics,
    cancelSimulation,
    async simulateAsync(state, shot) {
      cancelSimulation();
      if (!worker && !failed) start();
      const current = worker;
      if (current) {
        try {
          return await new Promise<ShotResult>((resolve, reject) => {
            const id = ++serial;
            const timer = window.setTimeout(() => stop(new Error('Solver timeout')), 5000);
            pending = { id, resolve, reject, timer };
            current.postMessage({ id, state, shot });
          });
        } catch (error) {
          if (error instanceof Cancelled) throw error;
          if (current === worker) stop(new Error('Solver dispatch failed'));
          failed = true;
          console.warn('Using synchronous shot solver', error);
        }
      }
      return gamePhysics.simulate(state, shot);
    },
  };
}
