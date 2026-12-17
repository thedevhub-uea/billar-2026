import type { PhysicsState } from '@shared';
import { createCpuPort } from '../../src/ai';
import type { CpuWorkerRequest, CpuWorkerResponse } from '../../src/ai';
import { createDefaultTable } from '../../src/adapters/ignite/rack';
import type { CpuDecisionContext } from '../../src/ai';

const output = document.querySelector<HTMLElement>('#result');
const button = document.querySelector<HTMLButtonElement>('#run');
let heartbeats = 0;
window.setInterval(() => heartbeats++, 10);

function state(): PhysicsState {
  const zero = { x: 0, z: 0 };
  return {
    tick: 0,
    engineVersion: 'worker-integration',
    table: createDefaultTable(),
    balls: [
      { id: 0, pos: { x: 0.1, z: 0.28 }, v: zero, r: zero, sw: 0, potted: false },
      { id: 1, pos: { x: 0.88, z: 0.28 }, v: zero, r: zero, sw: 0, potted: false },
    ],
  };
}

function context(): CpuDecisionContext {
  return {
    shooter: 'cpu',
    state: state(),
    rules: { groups: { player: 'stripes', cpu: 'solids' } },
    legalTargetBalls: [1],
    ballInHand: false,
    isBreak: false,
    difficulty: 'hard',
    seed: 'worker-browser-seed',
  };
}

button?.addEventListener('click', async () => {
  if (!output) return;
  output.textContent = 'running';
  const startHeartbeats = heartbeats;
  const worker = new Worker(new URL('../../src/ai/worker.ts', import.meta.url), { type: 'module' });
  const request: CpuWorkerRequest = {
    type: 'decide',
    requestId: 'browser-integration',
    context: context(),
  };
  const timer = window.setTimeout(() => {
    worker.terminate();
    output.textContent = JSON.stringify({ ok: false, message: 'integration timeout' });
  }, 2_000);
  worker.onmessage = (event: MessageEvent<CpuWorkerResponse>) => {
    if (event.data.requestId !== request.requestId) return;
    if (event.data.type === 'done') {
      clearTimeout(timer);
      output.textContent = JSON.stringify({
        ok: true,
        decision: event.data.decision,
        simulations: event.data.simulations,
        heartbeats: heartbeats - startHeartbeats,
        realWorker: typeof Worker !== 'undefined',
      });
      worker.terminate();
    } else if (event.data.type === 'error') {
      clearTimeout(timer);
      output.textContent = JSON.stringify({ ok: false, message: event.data.message });
      worker.terminate();
    }
  };
  worker.postMessage(request);
});

(
  window as Window & { runInvalidWorkerRequest?: () => Promise<CpuWorkerResponse> }
).runInvalidWorkerRequest = () =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../../src/ai/worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<CpuWorkerResponse>) => {
      resolve(event.data);
      worker.terminate();
    };
    worker.onerror = (event) => {
      reject(new Error(event.message));
      worker.terminate();
    };
    worker.postMessage(null);
  });

(
  window as Window & {
    runTimeoutFallback?: () => Promise<{ decision: unknown; terminated: boolean }>;
  }
).runTimeoutFallback = async () => {
  let terminated = false;
  const decision = await createCpuPort({
    timeoutMs: 80,
    workerFactory: () => {
      const worker = new Worker(new URL('./never-respond-worker.ts', import.meta.url), {
        type: 'module',
      });
      return {
        get onmessage() {
          return worker.onmessage;
        },
        set onmessage(handler) {
          worker.onmessage = handler;
        },
        get onerror() {
          return worker.onerror;
        },
        set onerror(handler) {
          worker.onerror = handler;
        },
        get onmessageerror() {
          return worker.onmessageerror;
        },
        set onmessageerror(handler) {
          worker.onmessageerror = handler;
        },
        postMessage(message) {
          worker.postMessage(message);
        },
        terminate() {
          terminated = true;
          worker.terminate();
        },
      };
    },
  }).chooseDecision(context());
  return { decision, terminated };
};
