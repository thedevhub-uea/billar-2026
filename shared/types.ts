/**
 * Shared data contracts, version 0.
 *
 * Source of truth: docs/05-arquitectura-y-contratos.md (section 3).
 * RULE: changing anything here requires telling every group first.
 * Bump CONTRACTS_VERSION in ./version.ts when a change breaks existing code.
 */

/** 0 = cue ball, 1..15 = object balls. */
export type BallId = number;

/** Identifiers owned by the roguelike group (abilities/). Plain strings so content can grow. */
export type SpecialBallId = string;
export type AmuletId = string;
export type CardId = string;

/** Physics works on the XZ plane, in metres. */
export interface Vec2 {
  x: number;
  z: number;
}

export interface BallState {
  id: BallId;
  pos: Vec2;
  /** Linear velocity (m/s). */
  v: Vec2;
  /** Rolling velocity / spin (m/s). */
  r: Vec2;
  /** Side spin (rad/s). */
  sw: number;
  potted: boolean;
  special?: SpecialBallId;
}

/** Open or closed list of points describing a cushion. */
export type Polyline = Vec2[];

export interface Pocket {
  center: Vec2;
  radius: number;
}

export interface TableGeometry {
  width: number;
  height: number;
  ballRadius: number;
  cushions: Polyline[];
  pockets: Pocket[];
}

export interface PhysicsState {
  tick: number;
  balls: BallState[];
  table: TableGeometry;
  engineVersion: string;
}

export interface ShotInput {
  /** Radians, on the XZ plane. */
  angle: number;
  /** 0..1 */
  power: number;
  /** Cue tip offset from the ball centre, each axis in -1..1. */
  spin: { x: number; y: number };
  /** Cue ball position when placing with ball in hand. */
  cuePos?: Vec2;
}

export type PhysicsEvent =
  | { tick: number; type: 'ball_collision'; a: BallId; b: BallId; speed: number }
  | { tick: number; type: 'cushion_hit'; ball: BallId; speed: number }
  | { tick: number; type: 'ball_potted'; ball: BallId; pocket: number }
  | { tick: number; type: 'pocket_rattle'; ball: BallId; pocket: number }
  | { tick: number; type: 'shot_ended' };

export interface ShotResult {
  events: PhysicsEvent[];
  finalState: PhysicsState;
}

export type FoulType =
  'scratch' | 'no_contact' | 'wrong_ball_first' | 'no_cushion_after_contact' | 'ball_off_table';

export interface RuleResult {
  foul: FoulType | null;
  keepsTurn: boolean;
  winner?: 'player' | 'cpu';
  ballInHand: boolean;
}

export interface ScoreBreakdown {
  perBall: { ball: BallId; base: number; cushions: number; orderFactor: number }[];
  simultaneous: number;
  abilityMultipliers: { source: string; value: number }[];
  chaosClear: boolean;
  total: number;
}

export interface Streak {
  last: BallId | null;
  k: number;
}

export interface RunState {
  seed: string;
  round: number;
  shotsLeft: number;
  score: number;
  target: number;
  coins: number;
  streak: Streak;
  amulets: AmuletId[];
  cards: CardId[];
  rackSpecials: Record<BallId, SpecialBallId>;
}

/** Every saved blob (local or server) is wrapped in this envelope. */
export interface SaveEnvelope<T = unknown> {
  schemaVersion: number;
  engineVersion: string;
  /** Increases by one on every local save. Used to resolve sync conflicts. */
  revision: number;
  data: T;
}

export type GameMode = 'run' | 'duel';
export type CpuLevel = 'easy' | 'normal' | 'hard';
