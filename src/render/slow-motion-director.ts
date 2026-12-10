/**
 * SlowMotionDirector: turns big combos into a short slow-motion "movie moment".
 *
 * When a shot starts playing back, it reads the events the engine already simulated
 * (`currentPlayback.result.events`), asks `planSlowMotion()` whether the shot deserves
 * slow motion and, every frame BEFORE the engine advances:
 *   - sets the playback speed through `TimeScaleSink.setTimeScale()` (smooth ramp in/out);
 *   - drives the cinematic camera towards the pocket(s), and back to the full table.
 *
 * It never touches the physics or the game state: the result of the shot was computed
 * before playback started, so the same shot always ends the same way (tested in
 * tests/render/slow-motion.test.ts).
 */
import type { CinematicShot } from '../cameras/camera-controller';
import type { ComboPredictor, GameView, PlaybackView, TimeScaleSink } from './contracts';
import {
  SLOW_MOTION_RULES,
  planSlowMotion,
  timeScaleAt,
  type SlowMotionPlan,
  type SlowMotionRules,
} from './slow-motion-math';

/** The part of CameraController the director uses. */
export interface CinematicCamera {
  beginCinematic(shot: CinematicShot): void;
  endCinematic(): void;
}

export interface SlowMotionOptions {
  /** Off = always normal speed (setting "slow motion" in the options menu). */
  enabled?: boolean;
  /** Keep the slow speed but do not move the camera (`prefers-reduced-motion`). */
  reducedMotion?: boolean;
  rules?: Partial<SlowMotionRules>;
  /** From scoring (group 3), when available: lets Chaos Clear use 0.1×. */
  combos?: ComboPredictor;
}

export class SlowMotionDirector {
  private enabled: boolean;
  private reducedMotion: boolean;
  private rules: SlowMotionRules;
  private readonly combos: ComboPredictor | undefined;
  private playback: PlaybackView | null = null;
  private plan: SlowMotionPlan | null = null;
  private cinematic = false;
  /** True while the speed on the sink is one this director set. */
  private scaled = false;

  constructor(
    private readonly game: Pick<GameView, 'currentPlayback'>,
    private readonly time: TimeScaleSink,
    private readonly camera: CinematicCamera,
    options: SlowMotionOptions = {},
  ) {
    this.enabled = options.enabled ?? true;
    this.reducedMotion = options.reducedMotion ?? false;
    this.rules = { ...SLOW_MOTION_RULES, ...options.rules };
    this.combos = options.combos;
  }

  /** Plan of the shot being played back, if it has slow motion (for UI and debugging). */
  get currentPlan(): Readonly<SlowMotionPlan> | null {
    return this.plan;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.release();
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) this.stopCamera();
  }

  setRules(rules: Partial<SlowMotionRules>): void {
    this.rules = { ...SLOW_MOTION_RULES, ...rules };
  }

  /** Call once per frame, before the engine advances. */
  update(): void {
    const pb = this.game.currentPlayback;
    if (pb !== this.playback) {
      this.playback = pb;
      this.plan = pb && this.enabled ? this.makePlan(pb) : null;
    }
    if (!pb || !this.plan) {
      this.release();
      return;
    }
    const plan = this.plan;
    const scale = timeScaleAt(plan, pb.tick);
    if (Math.abs(scale - this.time.speed) > 1e-4) {
      this.time.setTimeScale(scale);
      this.scaled = scale !== 1;
    }

    const inWindow = pb.tick >= plan.rampInTick && pb.tick < plan.rampOutTick;
    if (inWindow && !this.reducedMotion) {
      this.camera.beginCinematic({
        focus: plan.focus,
        intensity: plan.intensity,
        keepInView: plan.keepInView,
      });
      this.cinematic = true;
    } else {
      this.stopCamera();
    }
  }

  dispose(): void {
    this.release();
  }

  private makePlan(pb: PlaybackView): SlowMotionPlan | null {
    const before = pb.before;
    const prediction = this.combos?.predictCombo(before, pb.result.events) ?? null;
    return planSlowMotion(
      {
        events: pb.result.events,
        objectBallsBefore: before.balls.filter((b) => b.id !== 0 && !b.potted).length,
        pockets: before.table.pockets,
        chaosClear: prediction?.chaosClear ?? false,
      },
      this.rules,
    );
  }

  /** Back to normal speed and the full table. */
  private release(): void {
    if (this.scaled) {
      this.scaled = false;
      if (this.time.speed !== 1) this.time.setTimeScale(1);
    }
    this.stopCamera();
  }

  private stopCamera(): void {
    if (!this.cinematic) return;
    this.cinematic = false;
    this.camera.endCinematic();
  }
}
