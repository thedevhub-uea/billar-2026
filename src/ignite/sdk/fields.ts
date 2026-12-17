import { Vector3 } from 'three';
import { random } from './runtime.js';

function validate(size: number, spacing: number) {
  if (
    !Number.isInteger(size) ||
    size < 2 ||
    size > 1024 ||
    !Number.isFinite(spacing) ||
    spacing < 0.001
  )
    throw RangeError('Grid dimensions');
}

/** Column-major for Rapier heightfields. Origin at grid centre. */
export class Terrain {
  readonly heights: Float32Array;
  constructor(
    readonly cells: number,
    readonly spacing: number,
    fn: (x: number, z: number) => number,
  ) {
    validate(cells, spacing);
    this.heights = Float32Array.from({ length: (cells + 1) ** 2 }, (_, i) =>
      fn(
        (Math.floor(i / (cells + 1)) - cells / 2) * spacing,
        ((i % (cells + 1)) - cells / 2) * spacing,
      ),
    );
    if (!this.heights.every(Number.isFinite)) throw RangeError('Invalid elevation');
  }
  get width() {
    return this.cells * this.spacing;
  }
  height(x: number, z: number) {
    if (!Number.isFinite(x + z)) throw RangeError('Terrain coordinates');
    const n = this.cells;
    const u = Math.min(n, Math.max(0, x / this.spacing + n / 2)),
      v = Math.min(n, Math.max(0, z / this.spacing + n / 2));
    const i = Math.min(n - 1, Math.floor(u)),
      j = Math.min(n - 1, Math.floor(v)),
      a = u - i,
      b = v - j;
    const k = i * (n + 1) + j,
      h = this.heights;
    return (
      (1 - a) * ((1 - b) * h[k]! + b * h[k + 1]!) +
      a * ((1 - b) * h[k + n + 1]! + b * h[k + n + 2]!)
    );
  }
  static hills(seed: number, amplitude = 1) {
    const rng = random(seed),
      angles = Array.from({ length: 6 }, () => [rng() * Math.PI * 2, rng() * Math.PI * 2] as const);
    return (x: number, z: number) =>
      angles.reduce(
        (y, [a, b], i) =>
          y +
          (Math.sin((x * Math.sin(a) + z * Math.cos(a)) * 2 ** i * 0.09 + b) * amplitude) / 2 ** i,
        0,
      );
  }
}

/** Dissipative shallow flow approximation. Depth per cell, velocity on right & far faces. */
export class Water {
  readonly depth: Float64Array;
  readonly bed: Float64Array;
  readonly solid: Uint8Array;
  private u: Float64Array;
  private v: Float64Array;
  private change: Float64Array;
  wind = 0;
  time = 0;
  constructor(
    readonly size: number,
    readonly spacing: number,
    level = 1,
  ) {
    validate(size, spacing);
    if (!Number.isFinite(level) || level < 0) throw RangeError('Invalid depth');
    const n = size * size;
    this.depth = new Float64Array(n).fill(level);
    this.bed = new Float64Array(n);
    this.solid = new Uint8Array(n);
    this.u = new Float64Array(n);
    this.v = new Float64Array(n);
    this.change = new Float64Array(n);
  }
  get volume() {
    return this.depth.reduce((sum, h) => sum + h, 0) * this.spacing ** 2;
  }
  index(x: number, z: number) {
    if (!Number.isFinite(x + z)) throw RangeError('Water coordinates');
    const cell = (x: number) =>
      Math.max(0, Math.min(this.size - 1, Math.floor(x / this.spacing + this.size / 2)));
    return cell(x) + cell(z) * this.size;
  }
  pour(x: number, z: number, litres: number) {
    if (!Number.isFinite(x + z + litres)) throw RangeError('Invalid source');
    const i = this.index(x, z);
    if (!this.solid[i])
      this.depth[i] = Math.max(0, this.depth[i]! + (litres * 0.001) / this.spacing ** 2);
  }
  private flux(i: number, j: number, field: Float64Array, dt: number) {
    if (this.solid[i] || this.solid[j]) {
      field[i] = 0;
      return;
    }
    const a = this.depth[i]!,
      b = this.depth[j]!,
      s = dt / this.spacing;
    const left = a + this.bed[i]!,
      right = b + this.bed[j]!,
      crest = Math.max(this.bed[i]!, this.bed[j]!);
    const h = Math.max(0, Math.max(left, right) - crest);
    // Below a nanometre, keep the residual volume but stop transferring it.
    if (h < 1e-9) {
      field[i] = 0;
      return;
    }
    const speed = (field[i]! + 9.81 * s * (left - right)) / (1 + 0.8 * dt);
    // Four disjoint outgoing budgets prevent a dry front from exporting negative water.
    const amount = Math.max(-b * 0.25, Math.min(a * 0.25, s * speed * h));
    field[i] = amount / (s * h);
    this.change[i] = this.change[i]! - amount;
    this.change[j] = this.change[j]! + amount;
  }
  step(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 1)
      throw RangeError('Invalid water step');
    let steps = 0;
    while (seconds > 1e-12) {
      let max = 0.001;
      for (let i = 0; i < this.depth.length; i++)
        max = Math.max(
          max,
          Math.sqrt(9.81 * this.depth[i]!) + Math.abs(this.u[i]!) + Math.abs(this.v[i]!),
        );
      const dt = Math.min(seconds, (0.32 * this.spacing) / max);
      if (!Number.isFinite(dt) || ++steps > 256) throw Error('Water step budget exceeded');
      this.change.fill(0);
      for (let i = 0; i < this.depth.length; i++) {
        if ((i + 1) % this.size) this.flux(i, i + 1, this.u, dt);
        if (i + this.size < this.depth.length) this.flux(i, i + this.size, this.v, dt);
      }
      for (let i = 0; i < this.depth.length; i++)
        this.depth[i] = Math.max(0, this.depth[i]! + this.change[i]!);
      seconds -= dt;
      this.time += dt;
    }
  }
  height(x: number, z: number) {
    const i = this.index(x, z),
      d = this.depth[i]!;
    return (
      this.bed[i]! + d + Math.min(d * 0.1, this.wind) * Math.sin(0.9 * x + 0.4 * z - 3 * this.time)
    );
  }
  sample(x: number, z: number) {
    const i = this.index(x, z),
      s = this.spacing;
    return {
      height: this.height(x, z),
      depth: this.depth[i]!,
      velocity: new Vector3(this.u[i], 0, this.v[i]),
      normal: new Vector3(
        this.height(x - s, z) - this.height(x + s, z),
        2 * s,
        this.height(x, z - s) - this.height(x, z + s),
      ).normalize(),
    };
  }
}

export class InteractionField {
  readonly pressure: Float32Array;
  private active = new Set<number>();
  constructor(readonly size: number) {
    validate(size, 1);
    this.pressure = new Float32Array(size ** 2);
  }
  touch(x: number, z: number, radius: number, force = 1) {
    if (!Number.isFinite(x + z + radius + force) || radius <= 0)
      throw RangeError('Invalid contact');
    for (let j = Math.max(0, Math.floor(z - radius)); j <= Math.min(this.size - 1, z + radius); j++)
      for (
        let i = Math.max(0, Math.floor(x - radius));
        i <= Math.min(this.size - 1, x + radius);
        i++
      ) {
        const k = j * this.size + i,
          v = Math.min(1, force * (1 - Math.hypot(i - x, j - z) / radius));
        if (v > this.pressure[k]!) {
          this.pressure[k] = v;
          this.active.add(k);
        }
      }
  }
  step(dt: number, update: (index: number, value: number) => void) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Contact step');
    const f = Math.exp(-dt * 3);
    for (const i of this.active) {
      const v = this.pressure[i]! * f;
      if (v < 0.001) this.active.delete(i);
      this.pressure[i] = v < 0.001 ? 0 : v;
      update(i, this.pressure[i]!);
    }
  }
}
