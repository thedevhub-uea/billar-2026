import { describe, expect, it, vi } from 'vitest';
import { createCpuPort } from '../../src/ai';
import { searchCpuDecision } from '../../src/ai';
import type { CpuDecisionContext, CpuWorkerResponse } from '../../src/ai';
import { gamePhysics } from '../../src/adapters/ignite/game-physics';
import { createGameRules } from '../../src/rules';
import { createDefaultTable } from '../../src/adapters/ignite/rack';

const physics = gamePhysics;
const baseState = physics.createRack('cpu-test', 'duel');

function context(ballInHand = false) {
  const state = structuredClone(baseState);
  if (ballInHand) state.balls.find((ball) => ball.id === 0)!.potted = true;
  return {
    shooter: 'cpu' as const,
    state,
    rules: { groups: { player: 'solids' as const, cpu: 'stripes' as const } },
    legalTargetBalls: [9],
    ballInHand,
    isBreak: false,
    difficulty: 'normal' as const,
    seed: 'repeatable-seed',
  };
}

function clearShotContext(): CpuDecisionContext {
  const zero = { x: 0, z: 0 };
  const state = {
    tick: 0,
    engineVersion: 'cpu-real-physics',
    table: createDefaultTable(),
    balls: [
      { id: 0, pos: { x: 0.1, z: 0.28 }, v: zero, r: zero, sw: 0, potted: false },
      { id: 1, pos: { x: 0.88, z: 0.28 }, v: zero, r: zero, sw: 0, potted: false },
    ],
  };
  return {
    shooter: 'cpu',
    state,
    rules: { groups: { player: 'stripes', cpu: 'solids' } },
    legalTargetBalls: [1],
    ballInHand: false,
    isBreak: false,
    difficulty: 'hard',
    seed: 'physical-candidate-seed',
  };
}

class TestWorker {
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  onmessageerror: ((event: MessageEvent) => void) | null = null;
  terminated = false;
  response: CpuWorkerResponse | null = null;

  postMessage(message: unknown): void {
    if (!this.response) return;
    const requestId = (message as { requestId: string }).requestId;
    queueMicrotask(() =>
      this.onmessage?.({
        data: { ...this.response, requestId },
      } as MessageEvent<unknown>),
    );
  }

  terminate(): void {
    this.terminated = true;
  }
}

describe('CPU decision port', () => {
  it('creates a finite executable fallback for a legal target', async () => {
    const decision = await createCpuPort({
      physics,
      workerFactory: () => new TestWorker(),
    }).chooseDecision(context());
    expect(decision.validation).toBe('executable');
    expect(decision.action.kind).toBe('shot');
    expect(Number.isFinite(decision.action.shot.angle)).toBe(true);
    expect(decision.action.shot.power).toBeGreaterThan(0);
  });

  it('validates a physical cue placement for ball in hand', async () => {
    const decision = await createCpuPort({
      physics,
      workerFactory: () => new TestWorker(),
    }).chooseDecision(context(true));
    expect(decision.action.kind).toBe('place-and-shot');
    expect(decision.action.cuePos).toBeDefined();
    const placed = physics.placeCueBall(context(true).state, decision.action.cuePos!);
    expect(placed.balls.find((ball) => ball.id === 0)?.potted).toBe(false);
  });

  it('returns an evaluated worker decision and terminates the worker', async () => {
    const worker = new TestWorker();
    worker.response = {
      type: 'done',
      requestId: '',
      simulations: 1,
      decision: {
        action: { kind: 'shot', shot: { angle: 0.4, power: 0.5, spin: { x: 0, y: 0 } } },
        validation: 'rules-legal',
        score: 100,
      },
    };
    const decision = await createCpuPort({ physics, workerFactory: () => worker }).chooseDecision(
      context(),
    );
    expect(decision.validation).toBe('rules-legal');
    expect(worker.terminated).toBe(true);
  });

  it('returns the executable fallback on timeout or a worker error', async () => {
    vi.useFakeTimers();
    const timeoutWorker = new TestWorker();
    const timeoutPromise = createCpuPort({
      physics,
      timeoutMs: 10,
      workerFactory: () => timeoutWorker,
    }).chooseDecision(context());
    await vi.advanceTimersByTimeAsync(12);
    const timeoutDecision = await timeoutPromise;
    expect(timeoutDecision.validation).toBe('executable');
    expect(timeoutWorker.terminated).toBe(true);

    const brokenWorker = new TestWorker();
    const brokenPromise = createCpuPort({
      physics,
      workerFactory: () => brokenWorker,
    }).chooseDecision(context());
    brokenWorker.onerror?.({ message: 'worker crashed' } as ErrorEvent);
    expect((await brokenPromise).validation).toBe('executable');
    expect(brokenWorker.terminated).toBe(true);
    vi.useRealTimers();
  });

  it('returns a controlled error if no legal target can produce an executable action', async () => {
    await expect(
      createCpuPort({ physics }).chooseDecision({ ...context(), legalTargetBalls: [] }),
    ).rejects.toThrow('No legal target balls');
  });

  it('evaluates candidates with full IGNITE simulations and Rules', () => {
    let simulations = 0;
    const decision = searchCpuDecision(
      clearShotContext(),
      gamePhysics,
      createGameRules(),
      undefined,
      () => simulations++,
      100,
    );
    expect(simulations).toBeGreaterThan(0);
    expect(Number.isFinite(decision.action.shot.angle)).toBe(true);
  });
});

it('terminates on cancellation and rejects a missing placement in a worker answer', async () => {
  const worker = new TestWorker();
  const reasons: string[] = [];
  const port = createCpuPort({
    physics,
    workerFactory: () => worker,
    observe: (m) => reasons.push(m.reason),
  });
  const pending = port.chooseDecision(context());
  port.cancel!();
  await pending;
  expect(worker.terminated).toBe(true);
  worker.response = {
    type: 'done',
    requestId: '',
    simulations: 1,
    decision: {
      validation: 'rules-legal',
      score: 100,
      action: { kind: 'shot', shot: { angle: 0, power: 0.3, spin: { x: 0, y: 0 } } },
    },
  };
  expect((await port.chooseDecision(context(true))).validation).toBe('executable');
  expect(reasons).toEqual(['cancel', 'error']);
});
