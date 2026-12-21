import { gamePhysics } from '../adapters/ignite/game-physics';
import type { CpuPort, PhysicsPort } from '../engine/ports';
import { spawnWorker } from '../adapters/workers';
import { chooseFallback } from './planner';
import plannerUrl from './worker.ts?worker&url';
import type { CpuDecision, CpuWorkerResponse } from './types';

interface WorkerLike {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  postMessage(message: unknown): void;
  terminate(): void;
}

export interface CpuMetrics {
  ms: number;
  simulations: number;
  validation: CpuDecision['validation'];
  reason: 'done' | 'timeout' | 'error' | 'cancel';
}
export interface CpuWorkerOptions {
  observe?: (metric: CpuMetrics) => void;
  physics?: PhysicsPort;
  timeoutMs?: number;
  workerFactory?: () => WorkerLike;
}

function createWorker(): WorkerLike {
  return spawnWorker(plannerUrl);
}

function isDecision(value: unknown): value is CpuDecision {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<CpuDecision>;
  return (
    typeof item.action === 'object' &&
    item.action !== null &&
    ['shot', 'place-and-shot'].includes(item.action.kind) &&
    typeof item.action.shot?.angle === 'number' &&
    Number.isFinite(item.action.shot.angle) &&
    typeof item.action.shot?.power === 'number' &&
    item.action.shot.power > 0 &&
    item.action.shot.power <= 1 &&
    typeof item.action.shot?.spin?.x === 'number' &&
    Number.isFinite(item.action.shot.spin.x) &&
    Math.abs(item.action.shot.spin.x) <= 1 &&
    typeof item.action.shot?.spin?.y === 'number' &&
    Number.isFinite(item.action.shot.spin.y) &&
    Math.abs(item.action.shot.spin.y) <= 1 &&
    (item.action.kind !== 'place-and-shot' ||
      (Number.isFinite(item.action.cuePos?.x) && Number.isFinite(item.action.cuePos?.z))) &&
    (item.score === null || (typeof item.score === 'number' && Number.isFinite(item.score))) &&
    ['executable', 'simulated', 'rules-legal'].includes(item.validation ?? '')
  );
}

function isResponse(value: unknown): value is CpuWorkerResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { requestId?: unknown }).requestId === 'string' &&
    ['ready', 'best', 'done', 'error'].includes(String((value as { type?: unknown }).type))
  );
}

function createRequestId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function createCpuPort(options: CpuWorkerOptions = {}): CpuPort {
  const physics = options.physics ?? gamePhysics;
  const timeoutMs = Math.min(2_000, Math.max(1, options.timeoutMs ?? 1_900));
  const workerFactory = options.workerFactory ?? createWorker;
  let cancel: (() => void) | undefined;
  return {
    cancel() {
      cancel?.();
    },
    async chooseDecision(context) {
      cancel?.();
      const started = performance.now();
      let simulations = 0;
      const report = (decision: CpuDecision, reason: CpuMetrics['reason']) =>
        options.observe?.({
          ms: performance.now() - started,
          simulations,
          validation: decision.validation,
          reason,
        });
      const usable = (value: unknown): value is CpuDecision => {
        if (!isDecision(value) || (value.action.kind === 'place-and-shot') !== context.ballInHand)
          return false;
        if (context.ballInHand) {
          try {
            physics.placeCueBall(context.state, value.action.cuePos!, context.isBreak);
          } catch {
            return false;
          }
        }
        return true;
      };
      const fallback = chooseFallback(context, physics);
      let worker: WorkerLike;
      try {
        worker = workerFactory();
      } catch {
        report(fallback, 'error');
        return fallback;
      }

      return new Promise<CpuDecision>((resolve) => {
        let settled = false;
        let latest: CpuDecision = fallback;
        const timer = setTimeout(
          () => finish(latest, 'timeout'),
          Math.max(1, timeoutMs - (performance.now() - started)),
        );
        const requestId = createRequestId();
        const finish = (decision: CpuDecision, reason: CpuMetrics['reason'] = 'error') => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          worker.onmessage = null;
          worker.onerror = null;
          worker.onmessageerror = null;
          worker.terminate();
          cancel = undefined;
          resolve(decision);
          report(decision, reason);
        };
        cancel = () => finish(latest, 'cancel');
        worker.onmessage = (event) => {
          if (!isResponse(event.data)) {
            finish(latest);
            return;
          }
          const response = event.data;
          if (response.requestId !== requestId) return;
          if (response.type === 'ready' && usable(response.fallback)) {
            latest = response.fallback;
          } else if (
            (response.type === 'best' || response.type === 'done') &&
            usable(response.decision)
          ) {
            simulations = response.simulations ?? simulations;
            latest = response.decision;
            if (response.type === 'done') finish(latest, 'done');
          } else if (response.type === 'error') {
            finish(latest);
          } else {
            finish(latest);
          }
        };
        worker.onerror = () => finish(latest);
        worker.onmessageerror = () => finish(latest);
        try {
          worker.postMessage({ type: 'decide', requestId, context });
        } catch {
          finish(latest);
        }
      });
    },
  };
}
