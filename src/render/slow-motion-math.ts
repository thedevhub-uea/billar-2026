/**
 * Slow-motion decision. Pure TypeScript: no Three.js, no DOM, no engine.
 *
 * The engine simulates the whole shot before playing it back (docs/05, section 5), so the
 * moment every ball drops is known in advance. From those events this module decides
 * whether the shot deserves slow motion, how slow, when, and where the camera should look.
 *
 * Speeds follow docs/04-reglas-y-diseno.md, section 6:
 *   1 ball 1× · double 0.5× · triple 0.3× · 4 or more 0.2× · last ball on the table 0.2×
 *   · Chaos Clear 0.1× · at most 1.5 s of real time in slow motion.
 *
 * Slow motion only changes how fast the precomputed shot is played back, never the result.
 */
import { PHYSICS_TICK_RATE, type BallId, type PhysicsEvent, type Vec2 } from '@shared';
import type { DeepReadonly } from './contracts';

export interface SlowMotionRules {
  /** Minimum number of object balls potted in one shot to trigger slow motion (≥ 2). */
  minCombo: number;
  /** Speed for 2, 3 and 4+ balls. */
  comboSpeeds: readonly [number, number, number];
  /** Speed when the shot pots the last object ball on the table. */
  lastBallSpeed: number;
  /** Speed for a Chaos Clear (only known if scoring provides a prediction). */
  chaosClearSpeed: number;
  /** Most real seconds spent at the slow speed. */
  maxRealSeconds: number;
  /** Real seconds of slow motion before the first ball of the window drops. */
  leadRealSeconds: number;
  /** Real seconds of slow motion after the last ball of the window drops. */
  tailRealSeconds: number;
  /** Real seconds of the smooth ramp into and out of slow motion. */
  rampRealSeconds: number;
  /** Pots further apart than this (game seconds) are not part of the same moment. */
  clusterSeconds: number;
}

export const SLOW_MOTION_RULES: Readonly<SlowMotionRules> = {
  minCombo: 2,
  comboSpeeds: [0.5, 0.3, 0.2],
  lastBallSpeed: 0.2,
  chaosClearSpeed: 0.1,
  maxRealSeconds: 1.5,
  leadRealSeconds: 0.45,
  tailRealSeconds: 0.35,
  rampRealSeconds: 0.25,
  clusterSeconds: 1.2,
};

export type SlowMotionReason = 'combo' | 'last_ball' | 'chaos_clear';

export interface SlowMotionPlan {
  reason: SlowMotionReason;
  /** Playback speed while slowed (0.1..1). */
  factor: number;
  /** Object balls potted in the whole shot. */
  potted: number;
  /** Ticks of the playback timeline (same as `PhysicsEvent.tick`). */
  rampInTick: number;
  slowStartTick: number;
  slowEndTick: number;
  rampOutTick: number;
  /** Where the camera looks: the pocket(s) of the balls in the slow window. */
  focus: Vec2;
  /** Radius (m) around `focus` that must stay on screen (several pockets). */
  keepInView: number;
  /** 0..1, how close and dramatic the camera gets. */
  intensity: number;
  /** Balls that drop inside the slow window. */
  balls: BallId[];
}

export interface SlowMotionInput {
  events: readonly DeepReadonly<PhysicsEvent>[];
  /** Object balls (id ≠ 0) still on the table before the shot. */
  objectBallsBefore: number;
  /** Pocket centres, indexed like `ball_potted.pocket`. */
  pockets: readonly DeepReadonly<{ center: Vec2 }>[];
  /** From scoring, when it can predict it (see `ComboPredictor` in contracts.ts). */
  chaosClear?: boolean;
}

/** Speed for a number of balls potted in one shot (1 = no slow motion). */
export function comboSpeed(potted: number, rules: SlowMotionRules = SLOW_MOTION_RULES): number {
  if (potted < Math.max(2, rules.minCombo)) return 1;
  const [two, three, four] = rules.comboSpeeds;
  if (potted >= 4) return four;
  return potted === 3 ? three : two;
}

/** Camera intensity for a speed: the slower, the closer and more cinematic. */
export function cinematicIntensity(factor: number): number {
  if (factor <= 0.1) return 1;
  if (factor <= 0.2) return 0.8;
  if (factor <= 0.3) return 0.5;
  return 0.25;
}

/**
 * Decides the slow motion for a shot, or `null` when it plays at normal speed.
 * Deterministic: the same events always give the same plan.
 */
export function planSlowMotion(
  input: SlowMotionInput,
  rules: SlowMotionRules = SLOW_MOTION_RULES,
): SlowMotionPlan | null {
  const pots = input.events
    .filter(
      (e): e is DeepReadonly<Extract<PhysicsEvent, { type: 'ball_potted' }>> =>
        e.type === 'ball_potted' && e.ball !== 0,
    )
    .slice()
    .sort((a, b) => a.tick - b.tick);
  const potted = pots.length;
  if (potted === 0) return null;

  const lastBall = input.objectBallsBefore > 0 && potted >= input.objectBallsBefore;
  let factor = comboSpeed(potted, rules);
  let reason: SlowMotionReason = 'combo';
  if (lastBall && rules.lastBallSpeed < factor) {
    factor = rules.lastBallSpeed;
    reason = 'last_ball';
  }
  if (input.chaosClear && rules.chaosClearSpeed < factor) {
    factor = rules.chaosClearSpeed;
    reason = 'chaos_clear';
  }
  if (factor >= 1) return null;

  // The decisive moment: the last cluster of pots (pots close together in time).
  const gap = rules.clusterSeconds * PHYSICS_TICK_RATE;
  let first = pots.length - 1;
  while (first > 0 && pots[first]!.tick - pots[first - 1]!.tick <= gap) first--;
  let window = pots.slice(first);

  // Real time → playback ticks at the slow speed.
  const ticksAtSlow = (realSeconds: number) => realSeconds * PHYSICS_TICK_RATE * factor;
  const lastTick = window[window.length - 1]!.tick;
  const slowEndTick = lastTick + ticksAtSlow(rules.tailRealSeconds);
  let slowStartTick = window[0]!.tick - ticksAtSlow(rules.leadRealSeconds);
  // Never more than `maxRealSeconds` slowed: keep the end (the decisive drop).
  const longest = ticksAtSlow(rules.maxRealSeconds);
  if (slowEndTick - slowStartTick > longest) {
    slowStartTick = slowEndTick - longest;
    window = window.filter((p) => p.tick >= slowStartTick);
  }
  slowStartTick = Math.max(0, slowStartTick);
  // Ramps: average speed during a ramp is about (1 + factor) / 2.
  const rampTicks = rules.rampRealSeconds * PHYSICS_TICK_RATE * ((1 + factor) / 2);

  const { focus, keepInView } = focusOn(window, input.pockets);
  return {
    reason,
    factor,
    potted,
    rampInTick: Math.max(0, slowStartTick - rampTicks),
    slowStartTick,
    slowEndTick,
    rampOutTick: slowEndTick + rampTicks,
    focus,
    keepInView,
    intensity: cinematicIntensity(factor),
    balls: window.map((p) => p.ball),
  };
}

/** Centre of the pockets involved and the radius needed to keep all of them on screen. */
function focusOn(
  window: readonly { pocket: number }[],
  pockets: readonly DeepReadonly<{ center: Vec2 }>[],
): { focus: Vec2; keepInView: number } {
  const centres = [...new Set(window.map((p) => p.pocket))]
    .map((i) => pockets[i]?.center)
    .filter((c): c is DeepReadonly<Vec2> => c !== undefined);
  if (centres.length === 0) return { focus: { x: 0, z: 0 }, keepInView: 0 };
  const x = centres.reduce((s, c) => s + c.x, 0) / centres.length;
  const z = centres.reduce((s, c) => s + c.z, 0) / centres.length;
  const keepInView = Math.max(...centres.map((c) => Math.hypot(c.x - x, c.z - z)));
  return { focus: { x, z }, keepInView };
}

/**
 * Playback speed at a playback tick: 1 outside the plan, `factor` inside the slow window,
 * smooth ramps in between. Depends only on the tick, so it is the same on every machine
 * and at any frame rate.
 */
export function timeScaleAt(plan: SlowMotionPlan | null, tick: number): number {
  if (!plan) return 1;
  const { factor, rampInTick, slowStartTick, slowEndTick, rampOutTick } = plan;
  if (tick <= rampInTick || tick >= rampOutTick) return 1;
  if (tick >= slowStartTick && tick <= slowEndTick) return factor;
  const t =
    tick < slowStartTick
      ? (tick - rampInTick) / Math.max(1e-6, slowStartTick - rampInTick)
      : 1 - (tick - slowEndTick) / Math.max(1e-6, rampOutTick - slowEndTick);
  const s = t * t * (3 - 2 * t);
  return 1 + (factor - 1) * s;
}
