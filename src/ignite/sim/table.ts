import { Vector3 as V } from 'three';
export const R = 0.028575,
  M = 0.17,
  I = 0.4 * M * R * R,
  G = 9.81;
export const X = 1.27,
  Z = 0.635,
  H = 0.0363,
  FLOOR = -0.79;
export const holeRadius = 0.066;
export const pockets = [1, -1].flatMap((s) =>
  [0, -1, 1].map((t) => new V(t * (X + 0.023), 0, s * (Z + (t ? 0.023 : 0.042)))),
);
export type Rail = { center: V; axis: V; out: V; length: number; left: number; right: number };
export const rails: Rail[] = [];
// Local x runs along the rail, z points away from the baize.
for (const s of [-1, 1]) {
  for (const i of [-1, 1]) {
    const length = X - 0.084 - 0.064;
    rails.push({
      center: new V(i * (0.064 + length / 2), 0, s * Z),
      axis: new V(s, 0, 0),
      out: new V(0, 0, s),
      length,
      left: i * s < 0 ? 0.035 : 0.011,
      right: i * s > 0 ? 0.035 : 0.011,
    });
  }
  rails.push({
    center: new V(s * X, 0, 0),
    axis: new V(0, 0, -s),
    out: new V(s, 0, 0),
    length: 2 * (Z - 0.084),
    left: 0.035,
    right: 0.035,
  });
}
export function local(rail: Rail, x: number, z: number, y = 0) {
  return rail.center.clone().addScaledVector(rail.axis, x).addScaledVector(rail.out, z).setY(y);
}
export const segments = rails.flatMap((r, index) => {
  const l = r.length / 2;
  const ends = [
    local(r, -l - r.left, 0.045, H),
    local(r, -l, 0, H),
    local(r, l, 0, H),
    local(r, l + r.right, 0.045, H),
  ];
  return ends.slice(1).map((b, j) => {
    const a = ends[j]!,
      d = b.clone().sub(a);
    return { a, d, length2: d.lengthSq(), index };
  });
});
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(x, max));
export function random(seed = 87) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
