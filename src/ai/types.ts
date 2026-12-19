import type { Streak, BallId, CpuLevel, PhysicsState, ShotInput, Vec2 } from '@shared';
import type { TableRules, EightBallRulesState } from '../rules/types';
import type { Shooter } from '../engine/ports';

export interface CpuDecisionContext extends TableRules {
  shooter: Shooter;
  state: PhysicsState;
  rules: EightBallRulesState;
  legalTargetBalls: BallId[];
  ballInHand: boolean;
  isBreak: boolean;
  difficulty: CpuLevel;
  streak?: Streak;
  seed: string;
}

export interface ExecutableCpuAction {
  kind: 'shot' | 'place-and-shot';
  shot: ShotInput;
  cuePos?: Vec2;
}

export interface CpuDecision {
  action: ExecutableCpuAction;
  /** Executability does not imply the simulated outcome is free of fouls. */
  validation: 'executable' | 'simulated' | 'rules-legal';
  score: number | null;
}

export type CpuWorkerRequest = {
  type: 'decide';
  requestId: string;
  context: CpuDecisionContext;
};

export type CpuWorkerResponse =
  | { type: 'ready'; requestId: string; fallback: CpuDecision }
  | { type: 'best'; simulations?: number; requestId: string; decision: CpuDecision }
  | { type: 'done'; requestId: string; decision: CpuDecision; simulations: number }
  | { type: 'error'; requestId: string; message: string };
