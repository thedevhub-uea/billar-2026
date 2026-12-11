/**
 * Contracts of the graphics, cameras and shot-control part (group 2).
 *
 * Golden rule: graphics only READ the game. Every view below is read-only, and the shot
 * control never applies forces: it hands a `ShotInput` to whoever runs the turn.
 *
 * `GameEngine` already satisfies `GameView`, `ShotSink` and `TimeScaleSink` exactly as it is,
 * so nothing in the engine had to change.
 *
 * Items marked "NEEDED FROM PHYSICS" are not in `shared/` yet. They live here until the
 * physics group adopts them (then they move to `shared/types.ts`, telling every group).
 */
import type {
  BallId,
  GameEventMap,
  GamePhase,
  PhysicsEvent,
  PhysicsState,
  ShotInput,
  TableGeometry,
  Vec2,
} from '@shared';
import type { Shooter } from '../engine/ports';

/** Recursively read-only version of a plain data type. */
export type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends ArrayLike<number> & { buffer: ArrayBufferLike }
    ? T
    : T extends readonly (infer U)[]
      ? ReadonlyArray<DeepReadonly<U>>
      : T extends object
        ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
        : T;

/**
 * NEEDED FROM PHYSICS: where every ball is during a shot that was already simulated.
 *
 * `simulate()` computes the whole shot up front, but `ShotResult` only carries the events
 * and the final state. Without this, the balls cannot be animated during playback (with
 * the current mock they stand still and jump to the end).
 *
 * Expected as an optional field: `ShotResult.trajectory`.
 * Ticks use the same timeline as `PhysicsEvent.tick` and the engine's playback tick.
 */
export interface BallTrajectory {
  /** Tick of the first sample. */
  readonly startTick: number;
  /** Ticks between two samples (1 = every physics tick, 120 per second). */
  readonly step: number;
  /** Ball ids, in the order used by `positions` and `pottedAtTick`. */
  readonly ballIds: readonly BallId[];
  /** Number of samples stored. */
  readonly sampleCount: number;
  /** x, z of every ball for every sample: `positions[(sample * balls + i) * 2 + 0 | 1]`. */
  readonly positions: Float32Array;
  /** Tick when each ball dropped into a pocket, or `Infinity` if it stayed on the table. */
  readonly pottedAtTick: readonly number[];
}

/** What a shot result may carry: the shared fields plus the optional trajectory. */
export type ShotResultView = DeepReadonly<{ events: PhysicsEvent[]; finalState: PhysicsState }> & {
  readonly trajectory?: BallTrajectory;
};

export interface PlaybackView {
  readonly shooter: Shooter;
  readonly shot: DeepReadonly<ShotInput>;
  readonly before: DeepReadonly<PhysicsState>;
  readonly result: ShotResultView;
  /** Current playback position, in physics ticks (fractional). */
  readonly tick: number;
  readonly endTick: number;
}

/** Subscribe-only side of the event bus. */
export interface GameEvents {
  on<K extends keyof GameEventMap>(
    name: K,
    listener: (payload: GameEventMap[K]) => void,
  ): () => void;
}

/** Read-only view of the game. `GameEngine` satisfies it. */
export interface GameView {
  readonly phase: GamePhase;
  readonly table: DeepReadonly<PhysicsState> | null;
  readonly turn: Shooter | null;
  readonly ballInHand: boolean;
  readonly currentPlayback: PlaybackView | null;
  readonly bus: GameEvents;
}

/** Receives what the player decides. `GameEngine` satisfies it. */
export interface ShotSink {
  startCharging(): void;
  cancelCharging(): void;
  shoot(shot: ShotInput): void;
  placeCueBall(pos: Vec2): void;
}

/**
 * Slow motion only changes how fast the precomputed shot is played back, never its result.
 * `GameEngine.update(dt)` already multiplies `dt` by this factor.
 */
export interface TimeScaleSink {
  setTimeScale(factor: number): void;
  readonly speed: number;
}

/** A ball as the renderer sees it in one frame: a copy, never a reference to physics. */
export interface BallPose {
  id: BallId;
  x: number;
  z: number;
  potted: boolean;
}

/** Everything the renderer needs for one frame. */
export interface TableFrame {
  readonly table: DeepReadonly<TableGeometry>;
  readonly balls: readonly Readonly<BallPose>[];
  /** True while a shot is being played back (balls may be moving). */
  readonly moving: boolean;
}

/**
 * OPTIONAL FROM PHYSICS: exact prediction for the aim guides. When missing, the guides use
 * a geometric approximation (see aim-geometry.ts) that is only used for drawing.
 */
export interface AimPredictor {
  predictAim(
    state: DeepReadonly<PhysicsState>,
    shot: DeepReadonly<ShotInput>,
  ): { cuePath: Vec2[]; hitBall?: BallId; hitBallDir?: Vec2 } | null;
}

/**
 * OPTIONAL FROM SCORING (group 3): lets slow motion react to things only scoring knows,
 * such as Chaos Clear (0.1x). When missing, combos are counted from the potted balls.
 */
export interface ComboPredictor {
  predictCombo(
    before: DeepReadonly<PhysicsState>,
    events: readonly DeepReadonly<PhysicsEvent>[],
  ): { chaosClear: boolean } | null;
}
