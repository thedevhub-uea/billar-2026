import { Vector3 as V } from 'three';
import { M, R, G, X, Z, FLOOR, segments, pockets, holeRadius, clamp } from './table.ts';
import { Ball } from './ball.ts';
import { Net } from './net.ts';
import { Cloth } from './cloth.ts';
import { strike, geometry, type Shot, cueSpeed } from './cue.ts';

const n = new V(),
  j = new V(),
  r = new V(),
  t = new V(),
  u = new V(),
  other = new V(),
  down = new V(0, -R, 0);
const rolling = 0.0115,
  sliding = 0.2,
  spinDrag = 6.7;
export type Kind = 'cue' | 'ball' | 'rail' | 'lip' | 'net' | 'drop' | 'floor' | 'bed';
export type Impact = {
  speed?: number;
  otherId?: number;
  pocket?: number;
  kind: Kind;
  p: V;
  impulse: number;
  time: number;
  id: number;
  direction: V;
};
export function collide(a: Ball, b: Ball) {
  const d2 = a.p.distanceToSquared(b.p);
  if (d2 >= 4 * R * R || d2 < 1e-14) return 0;
  const d = Math.sqrt(d2);
  n.subVectors(a.p, b.p).multiplyScalar(1 / d);
  a.p.addScaledVector(n, R - d * 0.5);
  b.p.addScaledVector(n, d * 0.5 - R);
  const relative = u.subVectors(a.v, b.v).dot(n);
  if (relative >= 0) return 0;
  r.copy(n).multiplyScalar(-R);
  a.surface(r, u);
  b.surface(other.copy(n).multiplyScalar(R), t);
  u.sub(t);
  u.addScaledVector(n, -u.dot(n));
  const normal = -relative * M * 0.5 * (relative < -0.08 ? (a.bag < 0 ? 1.945 : 1.55) : 1);
  const friction = Math.min((0.056 * normal) / Math.max(1e-9, u.length()), M / 7);
  j.copy(n).multiplyScalar(normal).addScaledVector(u, -friction);
  a.impulse(j, r);
  b.impulse(j.negate(), r.negate());
  return normal;
}
// Contact with a fixed surface. n points toward the sphere centre.
function wall(b: Ball, restitution: number, mu: number) {
  const vn = b.v.dot(n);
  if (vn >= 0) return 0;
  const force = -vn * M * (vn < -0.12 ? 1 + restitution : 1);
  r.copy(n).multiplyScalar(-R);
  b.surface(r, u);
  u.addScaledVector(n, -u.dot(n));
  j.copy(n)
    .multiplyScalar(force)
    .addScaledVector(u, -Math.min(M / 3.5, (mu * force) / Math.max(1e-9, u.length())));
  b.impulse(j, r);
  return force;
}
function bed(b: Ball, dt: number, drag: number) {
  b.supported = true;
  b.surface(down, u);
  u.y = 0;
  b.slip = u.length();
  const limit = sliding * drag * G * dt;
  if (b.slip > 1e-10) b.impulse(u.multiplyScalar(-M * Math.min(1 / 3.5, limit / b.slip)), down);
  if (b.slip <= 3.5 * limit) {
    const v = Math.hypot(b.v.x, b.v.z);
    const f = v < 1e-8 ? 0 : Math.max(0, 1 - (rolling * G * dt * drag * b.glide) / v);
    b.v.x *= f;
    b.v.z *= f;
    b.w.z = -b.v.x / R;
    b.w.x = b.v.z / R;
  }
  b.w.y = Math.sign(b.w.y) * Math.max(0, Math.abs(b.w.y) - spinDrag * dt);
}
export type Stroke = { params: Shot; elapsed: number; hit: number; contact: V };
export class World {
  balls = Array.from({ length: 16 }, (_, i) => new Ball(i));
  constructor(public cloth = new Cloth()) {}
  nets = pockets.map((p) => new Net(p));
  events: Impact[] = [];
  onContact?: (ev: Impact) => void;
  onImpact?: (ev: Impact) => void;
  time = 0;
  accumulator = 0;
  steps = 0;
  hz = 720;
  iterations = 5;
  stroke?: Stroke;
  /** Second cue ball, struck together with ball 0. */
  twin?: Ball;
  railHits = Array.from({ length: 6 }, () => ({ p: new V(), time: -1, strength: 0 }));
  get live() {
    return this.balls.filter((b) => b.active);
  }
  get energy() {
    return this.balls.reduce((sum, b) => sum + (b.active ? b.energy : 0), 0);
  }
  reset() {
    this.time = 0;
    this.accumulator = 0;
    this.steps = 0;
    this.events.length = 0;
    this.stroke = undefined;
    this.twin = undefined;
    this.cloth.reset();
    for (const b of this.balls) {
      b.reset(0, 0);
      b.active = false;
      b.bounce = b.glide = 1;
    }
    for (const a of this.railHits) a.time = -1;
    for (const net of this.nets) net.reset();
  }
  rack() {
    this.reset();
    this.balls[0]!.reset(-0.635, 0);
    let i = 0;
    const order = [1, 10, 3, 6, 8, 14, 12, 4, 9, 7, 5, 13, 2, 15, 11];
    for (let row = 0; row < 5; row++)
      for (let k = 0; k <= row; k++)
        this.balls[order[i++]!]!.reset(
          0.635 + row * Math.sqrt(3) * (R + 0.000018),
          (k * 2 - row) * (R + 0.000018),
        );
  }
  canShoot() {
    const b = this.balls[0]!;
    return (
      !this.stroke &&
      b.active &&
      b.bag < 0 &&
      Math.abs(b.p.y - R) < 0.0002 &&
      b.v.lengthSq() < 0.0001
    );
  }
  shoot(s: Shot) {
    if (!this.canShoot()) return false;
    this.stroke = {
      params: { ...s },
      elapsed: 0,
      hit: 0.12 + 0.27 / cueSpeed(s),
      contact: this.balls[0]!.p.clone().add(geometry(s).r),
    };
    return true;
  }
  place(id: number, x: number, z: number) {
    if (Math.abs(x) > X - R || Math.abs(z) > Z - R || (this.stroke && id === 0)) return false;
    const p = new V(x, R, z);
    if (
      this.balls.some((b) => b.id !== id && b.active && b.p.distanceTo(p) < 2 * R) ||
      pockets.some((q) => Math.hypot(x - q.x, z - q.z) < holeRadius + 0.002)
    )
      return false;
    this.cloth.last[id] = undefined;
    const b = this.balls[id]!,
      q = b.q.clone();
    if (b.bag >= 0) this.nets[b.bag]!.wake();
    b.reset(x, z);
    b.q.copy(q);
    return true;
  }
  private emit(
    b: Ball,
    kind: Kind,
    impulse: number,
    p: V,
    direction: V = n,
    otherId?: number,
    pocket?: number,
    speed?: number,
  ) {
    if (impulse <= 0 && kind !== 'drop') return;
    const ev = {
      speed,
      otherId,
      pocket,
      kind,
      p: p.clone(),
      impulse,
      time: this.time,
      id: b.id,
      direction: direction.clone(),
    };
    this.onContact?.(ev);
    if (impulse < 0.009 && kind !== 'drop') return;
    this.events.push(ev);
    if (this.events.length > 80) this.events.shift();
    this.onImpact?.(ev);
  }
  advance(seconds: number) {
    this.accumulator += seconds;
    const h = 1 / this.hz;
    this.steps = 0;
    while (this.accumulator >= h - 1e-12) {
      let v2 = 0;
      for (const b of this.balls) if (b.active) v2 = Math.max(v2, b.v.lengthSq());
      const crowded = this.nets.some((n) => n.load > 7 && !n.asleep);
      const count = Math.max(
        crowded ? Math.ceil(1180 * h) : 1,
        Math.ceil((Math.sqrt(v2) * h) / (R * 0.17)),
      );
      for (let i = 0; i < count; i++) this.step(h / count);
      this.steps += count;
      this.accumulator -= h;
    }
  }
  private step(dt: number) {
    this.time += dt;
    if (this.time >= this.cloth.nextPrune) this.cloth.prune(this.time);
    const s = this.stroke;
    if (s) {
      const was = s.elapsed;
      s.elapsed += dt;
      if (was < s.hit && s.elapsed >= s.hit) {
        const impulse = strike(this.balls[0]!, s.params);
        if (this.twin) strike(this.twin, s.params);
        this.emit(this.balls[0]!, 'cue', impulse, s.contact, geometry(s.params).axis);
      }
      if (s.elapsed > s.hit + 0.36) this.stroke = undefined;
    }
    for (const net of this.nets) {
      net.energy = 0;
      net.load = 0;
      if (!net.asleep) net.tick(dt);
    }
    for (const b of this.balls)
      if (b.active) {
        if (b.bag >= 0 && this.nets[b.bag]!.asleep) {
          this.nets[b.bag]!.load++;
          continue;
        }
        b.onCloth = false;
        b.supported = false;
        b.slip = 0;
        b.v.y -= G * dt;
        if (b.bag < 0) {
          b.p.addScaledVector(b.v, dt);
          this.table(b, dt);
        }
        if (b.bag >= 0) this.nets[b.bag]!.load++;
      }
    let passes = this.iterations;
    for (const net of this.nets)
      if (!net.asleep) passes = Math.max(passes, Math.ceil(net.load * 0.65));
    for (let pass = 0; pass < passes; pass++) {
      let touched = false;
      for (let a = 0; a < 16; a++) {
        const b = this.balls[a]!;
        if (!b.active || (b.bag >= 0 && this.nets[b.bag]!.asleep)) continue;
        if (b.bag >= 0) {
          const impulse = this.nets[b.bag]!.resolve(b, dt);
          if (impulse > 0) {
            touched = true;
            this.emit(b, 'net', impulse, b.p, this.nets[b.bag]!.normal);
          }
        }
        for (let c = a + 1; c < 16; c++) {
          const k = this.balls[c]!;
          if (
            !k.active ||
            Math.abs(b.p.x - k.p.x) > 2 * R ||
            b.p.distanceToSquared(k.p) >= 4 * R * R - 1e-14
          )
            continue;
          const speed = this.onContact
            ? -other.subVectors(b.v, k.v).dot(n.subVectors(b.p, k.p).normalize())
            : undefined;
          const impulse = collide(b, k);
          touched = true;
          if (impulse > 0)
            this.emit(b, 'ball', impulse, t.lerpVectors(b.p, k.p, 0.5), n, k.id, undefined, speed);
        }
      }
      if (!touched) break;
    }
    for (const b of this.balls)
      if (b.active) {
        if (b.bag >= 0) {
          b.p.addScaledVector(b.v, dt);
          b.w.multiplyScalar(Math.exp(-3 * dt));
          this.nets[b.bag]!.energy += b.energy;
        }
        b.rotate(dt);
      }
    for (const net of this.nets)
      if (!net.asleep) {
        net.move(dt);
        net.settle(dt, this.balls);
      }
  }
  private table(b: Ball, dt: number) {
    const p = b.p,
      ax = Math.abs(p.x),
      az = Math.abs(p.z);
    if (ax < X + 0.157 && az < Z + 0.157 && p.y > -0.025) {
      let cushionContact = false;
      // A jump can land on the flat wood after clearing the rubber nose.
      const nearPocket =
        (ax > X - 0.1 || az > Z - 0.1) &&
        pockets.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < holeRadius ** 2);
      if (!nearPocket && (ax > X + 0.007 || az > Z + 0.007) && p.y > 0.049) {
        if (p.y <= R + 0.0445 && b.v.y < 0) {
          p.y = R + 0.0445;
          n.set(0, 1, 0);
          if (b.v.y < -0.12) this.emit(b, 'rail', wall(b, 0.51, 0.17), p);
          else {
            b.v.y = 0;
            bed(b, dt, 1.35);
          }
        }
        return;
      }
      if ((ax > X - R || az > Z - R) && p.y < 0.08) {
        for (const seg of segments) {
          t.subVectors(p, seg.a);
          const k = clamp(t.dot(seg.d) / seg.length2);
          n.copy(t).addScaledVector(seg.d, -k);
          const d = n.length();
          if (d >= R || d < 1e-9) continue;
          n.divideScalar(d);
          p.addScaledVector(n, R - d);
          const speed = Math.abs(b.v.dot(n));
          const impulse = wall(
            b,
            Math.min(0.97, clamp(0.83 - 0.02 * speed, 0.6, 0.83) * b.bounce),
            0.17,
          );
          cushionContact = true;
          if (impulse > 0.009) {
            const hit = this.railHits[seg.index]!;
            hit.time = this.time;
            hit.p.copy(p).addScaledVector(n, -R);
            hit.strength = clamp(impulse / 1.65);
          }
          if (impulse > 0)
            this.emit(
              b,
              'rail',
              impulse,
              p.clone().addScaledVector(n, -R),
              n,
              undefined,
              undefined,
              speed,
            );
        }
      }
      if (p.y > 0.048 + R) return;
      if (ax > X - 0.075 || az > Z - 0.075) {
        for (let i = 0; i < pockets.length; i++) {
          const q = pockets[i]!,
            x = p.x - q.x,
            z = p.z - q.z,
            d = Math.hypot(x, z);
          if (d > holeRadius + 0.004) continue;
          // Back leather only covers the portion beyond the cushion faces.
          const rise = Math.max(0, p.y - 0.048),
            horiz = Math.sqrt(Math.max(0, R * R - rise * rise));
          const along = x * Math.sign(q.x) + z * Math.sign(q.z);
          const arc = q.x === 0 ? -0.001 : Math.SQRT2 * d * Math.cos(2.32);
          if (d > holeRadius - horiz && along > arc) {
            n.set(-x / d, 0, -z / d);
            p.addScaledVector(n, d + horiz - holeRadius);
            n.y = rise > 0 ? rise / Math.max(0.00001, horiz) : -0.23;
            n.normalize();
            this.emit(b, 'lip', wall(b, 0.27, 0.12), p, n, undefined, i);
          }
          const distance = Math.hypot(p.x - q.x, p.z - q.z);
          if (distance >= holeRadius) continue;
          if (p.y <= 0) {
            b.bag = i;
            this.nets[i]!.wake();
            this.emit(b, 'drop', M * b.v.length(), p, n, undefined, i);
            return;
          }
          const rim = holeRadius - distance,
            dist = Math.hypot(rim, p.y);
          if (dist < R && distance > 1e-8) {
            n.set(((q.x - p.x) * rim) / distance, p.y, ((q.z - p.z) * rim) / distance).divideScalar(
              dist,
            );
            p.addScaledVector(n, R - dist);
            wall(b, 0.16, 0.22);
          }
          return;
        }
      }
      if (p.y > R + 0.0000001) return;
      if (ax < X + 0.061 && az < Z + 0.061) {
        p.y = R;
        if (b.v.y < -0.12) {
          n.set(0, 1, 0);
          this.cloth.contact(b, this.time, dt, -b.v.y);
          this.emit(b, 'bed', wall(b, cushionContact ? 0.115 : 0.46, 0.17), p);
        } else if (b.v.y <= 0) {
          b.v.y = 0;
          bed(b, dt, this.cloth.contact(b, this.time, dt));
        }
        return;
      }
    }
    // Outside the slate, keep escaped balls inside the studio walls.
    if (ax > 4.96 - R) {
      p.x = Math.sign(p.x) * (4.96 - R);
      n.set(-Math.sign(p.x), 0, 0);
      this.emit(b, 'floor', wall(b, 0.34, 0.2), p);
    }
    if (az > 3.905 - R) {
      p.z = Math.sign(p.z) * (3.905 - R);
      n.set(0, 0, -Math.sign(p.z));
      this.emit(b, 'floor', wall(b, 0.34, 0.2), p);
    }
    if (p.y <= FLOOR + R) {
      p.y = FLOOR + R;
      n.set(0, 1, 0);
      if (b.v.y < -0.18) this.emit(b, 'floor', wall(b, 0.38, 0.28), p);
      else {
        b.v.y = 0;
        bed(b, dt, 3);
      }
    }
  }
}
