/**
 * Ports: the interfaces each group implements so the engine can connect everything.
 *
 * The engine only knows these interfaces, never the concrete code. Until a group's real
 * implementation is ready, the mocks in ./mocks are used so nobody is blocked.
 *
 *   PhysicsPort  -> group 1 (IGNITE, connected from src/adapters/ignite)
 *   RulesPort    -> group 3 (src/rules)
 *   ScoringPort  -> group 3 (src/scoring)
 *   CpuPort      -> group 3 (src/ai)
 *   RunPort      -> group 4 (src/run)
 */
import type {
  GameMode,
  PhysicsEvent,
  PhysicsState,
  RuleResult,
  RunState,
  ShotInput,
  ShotResult,
  Streak,
  Vec2,
} from '@shared';
import type { DetailedScoreBreakdown } from '../scoring/types';
import type { Variant, LegalTargetsInput, RuleEvaluation, RuleInput } from '../rules/types';
import type { CpuDecision, CpuDecisionContext } from '../ai/types';

export type Shooter = 'player' | 'cpu';

export interface PhysicsPort {
  /** Initial table with the balls racked. Must be deterministic for a given seed. */
  createRack(seed: string, mode: GameMode, variant?: Variant): PhysicsState;
  /**
   * Simulates a whole shot until every ball stops. Must NOT mutate `state`
   * (the engine passes a copy anyway) and must be deterministic (RNF-02, RNF-07).
   */
  cancelSimulation?(): void;
  simulateAsync?(state: PhysicsState, shot: ShotInput): Promise<ShotResult>;
  simulate(state: PhysicsState, shot: ShotInput): ShotResult;
  /** Validates and places the cue ball, returning a detached state. */
  placeCueBall(state: PhysicsState, pos: Vec2, isBreak?: boolean): PhysicsState;
}

export interface RulesPort {
  evaluate(input: RuleInput): RuleEvaluation;
  getLegalTargets(input: LegalTargetsInput): number[];
}

export interface ScoreInput {
  events: PhysicsEvent[];
  before: PhysicsState;
  after: PhysicsState;
  run: Pick<RunState, 'streak'>;
  rule: RuleResult;
}

export interface ScoreOutput {
  breakdown: DetailedScoreBreakdown;
  streak: Streak;
}

export interface ScoringPort {
  score(input: ScoreInput): ScoreOutput;
}

export type RoundStatus = 'playing' | 'won' | 'lost';

export interface RunPort {
  variant?(round: number): Variant;
  createRun(seed: string): RunState;
  /** Returns a new RunState with the shot applied (score, shots left, streak...). */
  applyShot(run: RunState, score: ScoreOutput, rule: RuleResult): RunState;
  roundStatus(run: RunState, after: PhysicsState, score?: DetailedScoreBreakdown): RoundStatus;
  /** Coins and other rewards for winning the current round. */
  grantRoundReward(run: RunState): RunState;
  /** Prepares the next round: increases `round`, sets the new target and shots. */
  startNextRound(run: RunState, practice?: boolean): RunState;
}

export interface CpuPort {
  cancel?(): void;
  /** Must resolve within two seconds or return an executable fallback. */
  chooseDecision(context: CpuDecisionContext): Promise<CpuDecision>;
}

export interface EnginePorts {
  physics: PhysicsPort;
  rules: RulesPort;
  scoring: ScoringPort;
  run: RunPort;
  cpu: CpuPort;
}
