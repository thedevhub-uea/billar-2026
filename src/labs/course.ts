export const finish = 16;
export function checkpoint(n: number) {
  return { x: n ? Math.sin(n * 1.9) * 3 : 0, z: -5 * n };
}
export function bridge(n: number) {
  const a = checkpoint(n),
    b = checkpoint(n + 1);
  const dx = b.x - a.x,
    dz = b.z - a.z;
  return {
    x: (a.x + b.x) * 0.5,
    z: (a.z + b.z) * 0.5,
    length: Math.hypot(dx, dz),
    angle: Math.atan2(dx, dz),
  };
}
export function onCourse(x: number, z: number, n: number) {
  const a = checkpoint(n);
  if (Math.hypot(x - a.x, z - a.z) <= 1.4) return true;
  if (n >= finish) return false;
  const b = bridge(n),
    c = Math.cos(b.angle),
    s = Math.sin(b.angle);
  return (
    Math.abs((x - b.x) * c - (z - b.z) * s) <= 0.94 &&
    Math.abs((x - b.x) * s + (z - b.z) * c) <= b.length * 0.5
  );
}
export const barriers = [
  { x: -3, z: -6 },
  { x: 4, z: -10 },
  { x: 1, z: 8 },
  { x: -5, z: 5 },
];
