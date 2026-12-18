import { gamePhysics } from '../adapters/ignite/game-physics';
import { createGameRules } from '../rules';
import { searchCpuDecision } from './planner';
import type { CpuWorkerRequest, CpuWorkerResponse } from './types';

const scope = self as unknown as DedicatedWorkerGlobalScope;

function isRequest(value: unknown): value is CpuWorkerRequest {
  if (typeof value !== 'object' || value === null) return false;
  const request = value as Partial<CpuWorkerRequest>;
  const context = request.context;
  return (
    request.type === 'decide' &&
    typeof request.requestId === 'string' &&
    typeof context === 'object' &&
    context !== null &&
    Array.isArray(context.legalTargetBalls) &&
    Array.isArray(context.state?.balls) &&
    ['easy', 'normal', 'hard'].includes(context.difficulty)
  );
}

scope.onmessage = (event: MessageEvent<unknown>) => {
  const data = event.data;
  const requestId =
    typeof data === 'object' &&
    data !== null &&
    'requestId' in data &&
    typeof (data as { requestId?: unknown }).requestId === 'string'
      ? (data as { requestId: string }).requestId
      : 'invalid';
  if (!isRequest(data)) {
    const response: CpuWorkerResponse = {
      type: 'error',
      requestId,
      message: 'Invalid CPU worker request',
    };
    scope.postMessage(response);
    return;
  }
  try {
    let simulations = 0;
    const decision = searchCpuDecision(
      data.context,
      gamePhysics,
      createGameRules('loss'),
      (best) => {
        const response: CpuWorkerResponse =
          best.validation === 'executable'
            ? { type: 'ready', requestId, fallback: best }
            : { type: 'best', requestId, decision: best, simulations };
        scope.postMessage(response);
      },
      () => {
        simulations++;
      },
    );
    const response: CpuWorkerResponse = { type: 'done', requestId, decision, simulations };
    scope.postMessage(response);
  } catch (error) {
    const response: CpuWorkerResponse = {
      type: 'error',
      requestId,
      message: error instanceof Error ? error.message : String(error),
    };
    scope.postMessage(response);
  }
};
