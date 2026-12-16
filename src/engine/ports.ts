/**
 * Ports: the interfaces each group implements so the engine can connect everything.
 *
 * The engine only knows these interfaces, never the concrete code. Until a group's real
 * implementation is ready, the mocks in ./mocks are used so nobody is blocked.
 *
 *   PhysicsPort  -> group 1 (src/physics)
 *   RulesPort    -> group 3 (src/rules)
 *   ScoringPort  -> group 3 (src/scoring)
 *   CpuPort      -> group 3 (src/ai)
 *   RunPort      -> group 4 (src/run)
 */
import type {
  CpuLevel,
  GameMode,
  PhysicsEvent,
  PhysicsState,
  RuleResult,
  RunState,
  ScoreBreakdown,
  ShotInput,
  ShotResult,
  Streak,
} from '@shared';

export type Shooter = 'player' | 'cpu';

export interface PhysicsPort {
  /** Initial table with the balls racked. Must be deterministic for a given seed. */
  createRack(seed: string, mode: GameMode): PhysicsState;
  /**
   * Simulates a whole shot until every ball stops. Must NOT mutate `state`
   * (the engine passes a copy anyway) and must be deterministic (RNF-02, RNF-07).
   */
  cancelSimulation?(): void;
  simulateAsync?(state: PhysicsState, shot: ShotInput): Promise<ShotResult>;
  simulate(state: PhysicsState, shot: ShotInput): ShotResult;
}

export interface RuleInput {
  mode: GameMode;
  shooter: Shooter;
  events: PhysicsEvent[];
  before: PhysicsState;
  after: PhysicsState;
}

export interface RulesPort {
  evaluate(input: RuleInput): RuleResult;
}

export interface ScoreInput {
  events: PhysicsEvent[];
  before: PhysicsState;
  after: PhysicsState;
  run: RunState;
  rule: RuleResult;
}

export interface ScoreOutput {
  breakdown: ScoreBreakdown;
  streak: Streak;
}

export interface ScoringPort {
  score(input: ScoreInput): ScoreOutput;
}

export type RoundStatus = 'playing' | 'won' | 'lost';

export interface RunPort {
  createRun(seed: string): RunState;
  /** Returns a new RunState with the shot applied (score, shots left, streak...). */
  applyShot(run: RunState, score: ScoreOutput, rule: RuleResult): RunState;
  roundStatus(run: RunState, after: PhysicsState): RoundStatus;
  /** Coins and other rewards for winning the current round. */
  grantRoundReward(run: RunState): RunState;
  /** Prepares the next round: increases `round`, sets the new target and shots. */
  startNextRound(run: RunState): RunState;
}

export interface CpuPort {
  /** May run in a Web Worker, so it is async. Must answer in 2 s or less (RNF-04). */
  chooseShot(state: PhysicsState, level: CpuLevel): Promise<ShotInput>;
}

export interface EnginePorts {
  physics: PhysicsPort;
  rules: RulesPort;
  scoring: ScoringPort;
  run: RunPort;
  cpu: CpuPort;
}
