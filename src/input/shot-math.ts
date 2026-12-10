/**
 * Pure shot-control maths (no Three.js, no DOM), so it can be unit-tested.
 *
 * Conventions (they must match physics, see docs/graficos.md):
 * - angle: radians on the XZ plane, 0 = +x, direction = (cos a, sin a) in (x, z).
 * - power: 0..1.
 * - spin: cue tip offset from the ball centre, each axis -1..1.
 *   y > 0 = hit above centre (follow), y < 0 = below (draw/backspin), x = side (english).
 */
import type { Vec2 } from '@shared';
import { clamp, smoothstep, wrapAngle } from '../render/math';

/** Angle from `from` to `to`. Returns null if both points are (almost) the same. */
export function aimAngle(from: Vec2, to: Vec2): number | null {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  if (Math.hypot(dx, dz) < 1e-6) return null;
  return Math.atan2(dz, dx);
}

/** How much slower the aim turns while Shift is held. */
export const FINE_AIM_FACTOR = 0.15;

/**
 * Next aim angle. Normally the aim simply points at the mouse (`raw`). With fine aim it
 * only turns by a fraction of how much the mouse turned since the last event.
 */
export function nextAimAngle(
  current: number,
  raw: number,
  previousRaw: number,
  fine: boolean,
  factor = FINE_AIM_FACTOR,
): number {
  if (!fine) return wrapAngle(raw);
  return wrapAngle(current + wrapAngle(raw - previousRaw) * factor);
}

export interface PowerCurve {
  /** Seconds of holding the button to reach full power. */
  fullSeconds: number;
  /** Power of a click released immediately (so a tap still moves the ball). */
  min: number;
}

export const DEFAULT_POWER_CURVE: PowerCurve = { fullSeconds: 1.4, min: 0.03 };

/**
 * Power for how long the button has been held. Smooth at both ends: soft shots are easy
 * to dose and it eases into the cap instead of hitting it abruptly. Never above 1.
 */
export function powerFromHold(seconds: number, curve: PowerCurve = DEFAULT_POWER_CURVE): number {
  const t = smoothstep(0, curve.fullSeconds, Math.max(0, seconds));
  return clamp(curve.min + (1 - curve.min) * t, 0, 1);
}

/** Furthest the tip can be from the centre (beyond it the cue would miscue). */
export const MAX_SPIN_OFFSET = 0.8;

/**
 * Converts a click on the big cue-ball picture into a spin.
 * (dx, dy) is the pointer offset in pixels from the picture's centre (screen y grows down),
 * `radius` the picture's radius in pixels. The point is clamped inside the allowed circle.
 */
export function spinFromPointer(
  dx: number,
  dy: number,
  radius: number,
  maxOffset = MAX_SPIN_OFFSET,
): { x: number; y: number } {
  let x = dx / Math.max(radius, 1);
  let y = -dy / Math.max(radius, 1);
  const length = Math.hypot(x, y);
  if (length > maxOffset) {
    x = (x / length) * maxOffset;
    y = (y / length) * maxOffset;
  }
  return { x: roundSpin(x), y: roundSpin(y) };
}

function roundSpin(value: number): number {
  const r = Math.round(value * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}

export type SpinKind = 'none' | 'follow' | 'draw' | 'left' | 'right';

/** Main effect of a spin, to describe it in the UI. */
export function describeSpin(spin: { x: number; y: number }, threshold = 0.15): SpinKind[] {
  const kinds: SpinKind[] = [];
  if (spin.y > threshold) kinds.push('follow');
  if (spin.y < -threshold) kinds.push('draw');
  if (spin.x < -threshold) kinds.push('left');
  if (spin.x > threshold) kinds.push('right');
  return kinds.length ? kinds : ['none'];
}

/** Keeps a point inside a rectangle centred at the origin (ball-in-hand placement). */
export function clampToTable(p: Vec2, width: number, height: number, radius: number): Vec2 {
  return {
    x: clamp(p.x, -width / 2 + radius, width / 2 - radius),
    z: clamp(p.z, -height / 2 + radius, height / 2 - radius),
  };
}
