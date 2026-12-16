import { X, Z, R, clamp } from './table.ts';
import type { Ball } from './ball.ts';
import { preset, NX, NZ, side, type Simulation } from '../fiber-settings.ts';

// Sparse, timestamped history. The render system only reads this state.
// Contact samples use a physical footprint. Drawing density never affects the solver.
type Last = {
  x: number;
  z: number;
  stamp: number;
  last: number;
  idle: boolean;
  due: number;
  xLast: number;
  zLast: number;
  vx: number;
  vz: number;
};
type Footprint = { x: number; z: number; at: number };
export class Cloth {
  settings: Simulation;
  constructor(settings: Simulation = preset('Realistic')) {
    this.settings = settings;
    this.data = new Float32Array(this.cols * this.rows * 4);
  }
  get cols() {
    return this.settings.resolution;
  }
  get rows() {
    return this.cols / 2;
  }
  get tau() {
    return (this.settings.recovery * this.settings.damping) / Math.sqrt(this.settings.stiffness);
  }
  get enabled() {
    return this.settings.enabled;
  }
  set enabled(x: boolean) {
    this.settings.enabled = x;
  }
  data: Float32Array;
  changed = new Set<number>();
  active = new Set<number>();
  trail = new Map<number, Footprint>();
  last: (Last | undefined)[] = [];
  revision = 0;
  cost = 0;
  stamps = 0;
  nextPrune = 0;
  reset() {
    this.data.fill(0);
    this.active.clear();
    this.trail.clear();
    this.last = [];
    this.changed.clear();
    this.revision++;
    this.stamps = 0;
    this.nextPrune = 0;
    for (let j = 0; j < this.rows; j++) this.changed.add(j);
  }
  // Rebase the exponential clock and resample active footprints only.
  // Allocation takes place before committing the new configuration.
  configure(s: Simulation, now: number) {
    const old = this.cols,
      size = s.resolution,
      scale = size / old,
      tau = this.tau;
    const nextTau = (s.recovery * s.damping) / Math.sqrt(s.stiffness);
    if (size !== old || tau !== nextTau) {
      const next = size === old ? this.data : new Float32Array(size * size * 2);
      const active = new Set<number>();
      for (const k of this.active) {
        const i = (k / 4) % old,
          j = Math.floor(k / (old * 4));
        const time = now - ((now - this.data[k + 3]!) * nextTau) / tau;
        for (let y = Math.floor(j * scale); y < (j + 1) * scale; y++)
          for (let x = Math.floor(i * scale); x < (i + 1) * scale; x++) {
            const a = (x + size * y) * 4;
            if (
              !active.has(a) ||
              this.data[k + 2]! * Math.exp((time - now) / nextTau) >
                next[a + 2]! * Math.exp((next[a + 3]! - now) / nextTau)
            ) {
              next[a] = this.data[k]!;
              next[a + 1] = this.data[k + 1]!;
              next[a + 2] = this.data[k + 2]!;
              next[a + 3] = time;
            }
            active.add(a);
          }
      }
      this.data = next;
      this.active = active;
      this.changed.clear();
      for (let j = 0; j < size / 2; j++) this.changed.add(j);
      for (const point of this.trail.values()) point.at = now - ((now - point.at) * nextTau) / tau;
    }
    const { enabled, stiffness, damping, recovery, radius, precision, resolution, hz, persistent } =
      s;
    const settings = {
      enabled,
      stiffness,
      damping,
      recovery,
      radius,
      precision,
      resolution,
      hz,
      persistent,
    };
    if (Object.entries(settings).some(([k, v]) => this.settings[k as keyof Simulation] !== v)) {
      this.last = [];
      this.revision++;
      this.nextPrune = now;
    }
    this.settings = settings;
  }
  prune(now: number) {
    this.nextPrune = now + Math.min(0.22, this.tau * 0.6);
    const cutoff = now - 6 * this.tau;
    for (const i of this.active)
      if (this.data[i + 3]! < cutoff) {
        this.data.fill(0, i, i + 4);
        this.changed.add(Math.floor(i / 4 / this.cols));
        this.active.delete(i);
      }
    for (const [k, a] of this.trail) if (a.at < cutoff) this.trail.delete(k);
  }
  state(x: number, z: number, now: number) {
    const u = clamp(Math.floor(((x + X) * this.cols) / (2 * X)), 0, this.cols - 1);
    const v = clamp(Math.floor(((z + Z) * this.rows) / (2 * Z)), 0, this.rows - 1);
    const k = 4 * (u + v * this.cols),
      d = this.data,
      age = Math.max(0, now - d[k + 3]!),
      f = age > 6 * this.tau ? 0 : Math.exp(-age / this.tau);
    return { x: d[k]! * f, z: d[k + 1]! * f, pressure: d[k + 2]! * f, age };
  }
  measure(now: number) {
    let peak = 0,
      lean = 0,
      recovering = 0;
    const { data: d, tau, settings: s } = this;
    const held = new Set(
      this.last.filter((l) => l?.idle && now - l.last < 2 / s.hz).map((l) => Math.fround(l!.stamp)),
    );
    for (const i of this.active) {
      const age = Math.max(0, now - d[i + 3]!);
      const decay = Math.exp(-age / tau);
      peak = Math.max(peak, d[i + 2]! * decay);
      lean = Math.max(lean, Math.hypot(d[i]!, d[i + 1]!) * decay);
      if (age > 2 / s.hz && !held.has(d[i + 3]!)) recovering++;
    }
    return { peak, lean, recovering };
  }
  contact(b: Ball, now: number, dt: number, impact = 0) {
    b.onCloth = true;
    if (!this.enabled) return 1;
    const x = b.p.x,
      z = b.p.z;
    if (Math.abs(x) > X || Math.abs(z) > Z) return 1;
    const vx = b.v.x,
      vz = b.v.z,
      speed = Math.hypot(vx, vz);
    // v + omega cross (0,-R,0), evaluated before the solver applies friction.
    const ux = vx + R * b.w.z,
      uz = vz - R * b.w.x;
    const s = this.settings,
      prev = this.last[b.id]!;
    const idle = speed === 0 && b.w.lengthSq() < 1e-12;
    const interval = idle ? Math.max(1 / s.hz, Math.min(0.075, this.tau * 0.04)) : 1 / s.hz;
    // Drop the swept segment after a jump, respot or missed contact.
    const continuous =
      prev &&
      prev.idle === idle &&
      now - prev.last <= dt * 1.1 + 1e-8 &&
      Math.hypot(x - prev.xLast, z - prev.zLast) < 0.06;
    // Flush abrupt turns even at a very low sample frequency. Check continuity
    // against the previous solver position, not the last (possibly distant) stamp.
    const turn = continuous && Math.hypot(vx - prev.vx, vz - prev.vz) > 0.13;
    if (s.persistent && (impact > 0 || !continuous || turn || now + 1e-9 >= prev.due)) {
      const t = performance.now();
      const px = continuous ? prev.x : x,
        pz = continuous ? prev.z : z;
      const from = continuous ? prev.stamp : now;
      const step =
        Math.min((2 * X) / this.cols, s.radius * 0.001) * [0, 1.3, 0.8, 0.42][s.precision]!;
      const count = Math.max(1, Math.ceil(Math.hypot(x - px, z - pz) / step));
      for (let i = 1; i <= count; i++) {
        const a = i / count;
        this.stamp(
          px + (x - px) * a,
          pz + (z - pz) * a,
          vx,
          vz,
          ux,
          uz,
          b.w.y,
          from + (now - from) * a,
          impact,
        );
      }
      let due = continuous && !turn && impact === 0 ? prev.due + interval : now + interval;
      if (due <= now + 1e-9) due = now + interval;
      this.last[b.id] = { x, z, stamp: now, last: now, idle, due, xLast: x, zLast: z, vx, vz };
      this.cost += performance.now() - t;
    } else if (prev) {
      prev.last = now;
      prev.xLast = x;
      prev.zLast = z;
    }
    if (speed < 1e-8) return 1;
    const field = this.state(x, z, now);
    return (
      1 +
      (0.003 * (vz * vz - vx * vx)) / (speed * speed) -
      (s.persistent ? (0.008 * (vx * field.x + vz * field.z)) / speed : 0)
    );
  }
  private stamp(
    x: number,
    z: number,
    vx: number,
    vz: number,
    ux: number,
    uz: number,
    spin: number,
    now: number,
    impact: number,
  ) {
    const { settings: s, cols: n, data: d } = this;
    const cell = (2 * X) / n,
      rad = s.radius * 0.001;
    const ext = Math.max(rad, cell * 1.08);
    const cx = (x + X) / cell - 0.5,
      cz = (z + Z) / cell - 0.5,
      kernel = ext / cell;
    const tx = clamp(Math.floor((x + X) / side), 0, NX - 1),
      tz = clamp(Math.floor((z + Z) / side), 0, NZ - 1);
    this.trail.set(tx + tz * NX, { x, z, at: now });
    this.stamps++;
    this.revision++;
    const speed = Math.hypot(vx, vz),
      rolling = 0.28 / (0.09 + speed);
    const stiffness = 1 / Math.sqrt(s.stiffness),
      tau = this.tau;
    const amount = clamp(
      (0.55 +
        0.21 * Math.min(speed, 1) +
        0.24 * Math.min(1, Math.hypot(ux, uz)) +
        0.4 * Math.min(impact, 1)) *
        stiffness,
    );
    for (
      let row = Math.max(0, Math.ceil(cz - kernel));
      row <= Math.min(this.rows - 1, cz + kernel);
      row++
    ) {
      for (
        let col = Math.max(0, Math.ceil(cx - kernel));
        col <= Math.min(n - 1, cx + kernel);
        col++
      ) {
        const dx = (col - cx) * cell,
          dz = (row - cz) * cell;
        const t = Math.max(0, 1 - (dx * dx + dz * dz) / (ext * ext));
        if (t === 0) continue;
        const w = s.precision === 1 ? t : t * t * (s.precision === 3 ? 3 - 2 * t : 1);
        const k = 4 * (col + row * n),
          pressure = w * amount;
        const old = now - d[k + 3]! > 6 * tau ? 0 : d[k + 2]! * Math.exp((d[k + 3]! - now) / tau);
        // Tangential surface velocity across the finite patch includes the vertical spin.
        const sx = ux + spin * dz,
          sz = uz - spin * dx;
        const shear = 0.93 / (0.065 + Math.hypot(sx, sz));
        const bx = (rolling * vx + shear * sx) * stiffness,
          bz = (rolling * vz + shear * sz) * stiffness;
        if (pressure >= old || (pressure > 0.3 * old && bx * d[k]! + bz * d[k + 1]! < 0)) {
          const scale = w / Math.max(1, Math.hypot(bx, bz));
          d[k] = bx * scale;
          d[k + 1] = bz * scale;
          d[k + 2] = pressure;
          d[k + 3] = now;
          this.active.add(k);
          this.changed.add(row);
        }
      }
    }
  }
}
