import { Vector3 as V } from 'three';
import type { Ball } from './ball.ts';
import { M, I, R, clamp } from './table.ts';
export type Shot = {
  angle: number;
  power: number;
  elevation: number;
  side: number;
  vertical: number;
  chalk: number;
};
export const initialShot: Shot = {
  angle: 0,
  power: 0.68,
  elevation: 4,
  side: 0,
  vertical: 0,
  chalk: 1,
};
export function geometry(s: Shot) {
  const a = s.angle,
    e = (s.elevation * Math.PI) / 180;
  const axis = new V(Math.cos(a) * Math.cos(e), -Math.sin(e), Math.sin(a) * Math.cos(e));
  const right = new V(-Math.sin(a), 0, Math.cos(a));
  const up = new V().crossVectors(right, axis);
  const offset = right.clone().multiplyScalar(s.side).addScaledVector(up, s.vertical);
  offset.clampLength(0, 0.52);
  const r = offset
    .clone()
    .addScaledVector(axis, -Math.sqrt(1 - offset.lengthSq()))
    .multiplyScalar(R);
  return { axis, r, offset };
}
export const cueSpeed = (s: Shot) => 0.16 + 6.9 * s.power ** 1.5;
export function strike(b: Ball, s: Shot) {
  const { axis, r, offset } = geometry(s);
  const miss = clamp((offset.length() - 0.29 - 0.2 * s.chalk) * 4);
  const direction = axis.addScaledVector(offset, -(0.054 + 0.58 * miss)).normalize();
  const inv = 1 / 0.54 + 1 / M + new V().crossVectors(r, direction).lengthSq() / I;
  const impulse = ((1.74 - 0.38 * miss) * cueSpeed(s)) / inv;
  b.impulse(direction.multiplyScalar(impulse), r);
  return impulse;
}
