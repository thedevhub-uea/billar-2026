import { Vector3 as V } from 'three';
import { R, M, clamp } from './table.ts';
import type { Ball } from './ball.ts';

export const depth = 0.151,
  width = 0.078,
  lip = 0.066,
  top = -0.033;
const n = new V(),
  velocity = new V(),
  j = new V(),
  r = new V(),
  u = new V();
const modes = 16,
  TAU = 2 * Math.PI;
// Suspended mesh reduced to a moving bowl, anchored throat and coupled radial modes.
// The same shape functions are used for geometry and virtual work at the contacts.
export class Net {
  offset = new V();
  speed = new V();
  bulge = new Float64Array(modes);
  rate = new Float64Array(modes);
  accel = new Float64Array(modes);
  load = 0;
  peak = 0;
  private mass = 0.115;
  quiet = 0;
  asleep = false;
  energy = 0;
  normal = new V();
  wake() {
    this.quiet = 0;
    this.asleep = false;
  }
  settle(dt: number, balls: Ball[]) {
    if (!this.load || this.asleep) return;
    if (this.energy < 0.00076 * this.load && this.speed.lengthSq() < 0.008) this.quiet += dt;
    else this.quiet = 0;
    if (this.quiet > 0.68) {
      this.asleep = true;
      this.speed.setScalar(0);
      this.rate.fill(0);
      for (const b of balls)
        if (b.active && b.bag >= 0 && b.p.distanceTo(this.center) < 0.38) {
          b.v.setScalar(0);
          b.w.setScalar(0);
        }
    }
  }
  constructor(public center: V) {}
  reset() {
    this.wake();
    this.offset.setScalar(0);
    this.speed.setScalar(0);
    this.bulge.fill(0);
    this.rate.fill(0);
    this.load = this.peak = 0;
  }
  radial(a: number) {
    const f = (a / TAU + 2) * modes,
      i = Math.floor(f);
    return this.bulge[i % modes]! * (1 - f + i) + this.bulge[(i + 1) % modes]! * (f - i);
  }
  point(a: number, t: number, out: V) {
    const s = Math.min(1, t / 0.5),
      angle = Math.max(0, t - 0.5) * Math.PI;
    const rad = (lip + s * (width - lip + this.radial(a) * Math.cos(angle))) * Math.cos(angle);
    return out
      .set(
        this.center.x + rad * Math.cos(a),
        top - s * (depth + top) - width * Math.sin(angle),
        this.center.z + rad * Math.sin(a),
      )
      .addScaledVector(this.offset, s);
  }
  tick(dt: number) {
    const p = this.offset,
      v = this.speed;
    // Progressive hardening represents the finite length of the braided cords.
    const k = 42 + 22000 * (p.x * p.x + p.z * p.z);
    v.x += ((-k * p.x - 2.1 * v.x) * dt) / this.mass;
    v.z += ((-k * p.z - 2.1 * v.z) * dt) / this.mass;
    v.y += ((-(365 + 41000 * p.y * p.y) * p.y - 6.6 * v.y) * dt) / this.mass;

    this.peak = Math.max(this.peak, -p.y);
    for (let i = 0; i < modes; i++) {
      const b = this.bulge[i]!;
      this.accel[i] =
        (-245 * b +
          100 * (this.bulge[(i + 1) % modes]! + this.bulge[(i + modes - 1) % modes]! - 2 * b) -
          2.4 * this.rate[i]!) /
        0.026;
    }
    for (let i = 0; i < modes; i++) {
      this.rate[i]! += this.accel[i]! * dt;
    }
  }
  move(dt: number) {
    this.offset.addScaledVector(this.speed, dt);
    for (let i = 0; i < modes; i++) this.bulge[i]! += this.rate[i]! * dt;
  }
  resolve(b: Ball, dt: number) {
    const p = this.offset,
      v = this.speed;
    const s = clamp((top - b.p.y) / (depth + top - p.y));
    const x = b.p.x - this.center.x - p.x * s,
      z = b.p.z - this.center.z - p.z * s;
    const y = Math.min(0, b.p.y + depth - p.y);
    const a = Math.atan2(z, x),
      d = Math.hypot(x, y, z),
      planar = Math.hypot(x, z);
    const radius = lip + s * (width - lip + (this.radial(a) * planar) / Math.max(1e-8, d));
    const penetration = d + R - radius;
    if (penetration < -0.012 || d < 1e-8) return 0;
    n.set(-x, -y, -z).multiplyScalar(1 / d);
    if (y === 0 && s > 0 && s < 1) {
      n.y = (n.x * p.x + n.z * p.z - (width - lip + this.radial(a))) / (depth + top - p.y);
      n.normalize();
    }

    const f = (a / TAU + 2) * modes,
      i = Math.floor(f) % modes,
      h = (i + 1) % modes,
      t = f - Math.floor(f);
    const wi = (s * (1 - t) * planar) / d,
      wh = (s * t * planar) / d;
    const inv = 1 / M + (s * s) / this.mass + (wi * wi + wh * wh) / 0.026;
    velocity.copy(b.v).addScaledVector(v, -s);
    const vn = velocity.dot(n) + wi * this.rate[i]! + wh * this.rate[h]!;
    const bias = Math.min(0.09, (0.12 * Math.max(0, penetration - 0.00003)) / dt);
    if (vn >= bias || penetration - vn * dt < 0) return 0;
    this.normal.copy(n);
    const impulse = (bias - vn * (vn < -0.25 ? 1.12 : 1)) / inv;
    r.copy(n).multiplyScalar(-R);
    b.surface(r, u).addScaledVector(v, -s);
    u.addScaledVector(n, -u.dot(n));
    const friction = Math.min(
      (0.46 * impulse) / Math.max(1e-8, u.length()),
      1 / (3.5 / M + (s * s) / this.mass),
    );
    j.copy(n).multiplyScalar(impulse).addScaledVector(u, -friction);
    b.impulse(j, r);
    v.addScaledVector(j, -s / this.mass);
    this.rate[i]! += (impulse * wi) / 0.026;
    this.rate[h]! += (impulse * wh) / 0.026;
    return impulse;
  }
}
