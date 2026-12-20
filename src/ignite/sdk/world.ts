export interface Sector {
  dispose(): void;
  detail?(near: boolean): void;
}
export class Sectors<T extends Sector> {
  private active = new Map<string, { x: number; z: number; value: T; near: boolean }>();
  get count() {
    return this.active.size;
  }
  private last = '';
  private queue: { id: string; x: number; z: number; score: number; near: boolean }[] = [];
  get pending() {
    return this.queue.length;
  }
  private drain(deadline: number) {
    let remaining = this.preloadBudget;
    while (this.queue.length) {
      const item = this.queue[this.queue.length - 1]!;
      // Collision sectors are mandatory before the next physics step.
      if (
        !item.near &&
        (remaining-- <= 0 || (deadline !== Infinity && performance.now() >= deadline))
      )
        break;
      const { id, x, z, near } = item;
      const value = this.create(x, z);
      try {
        value.detail?.(near);
      } catch (error) {
        value.dispose();
        throw error;
      }
      this.active.set(id, { x, z, value, near });
      this.queue.pop();
    }
  }
  constructor(
    readonly width: number,
    readonly radius: number,
    private create: (x: number, z: number) => T,
    private readonly preloadBudget = Infinity,
    /** Soft limit per update, including eviction. Cannot defer collision sectors. */
    private readonly preloadMs = Infinity,
  ) {
    if (
      !Number.isFinite(width) ||
      width < 0.01 ||
      !Number.isInteger(radius) ||
      radius < 0 ||
      radius > 32 ||
      !(preloadMs > 0) ||
      (preloadBudget !== Infinity && (!Number.isSafeInteger(preloadBudget) || preloadBudget < 1))
    )
      throw RangeError('Sector dimensions');
  }
  update(px: number, pz: number, vx = 0, vz = 0) {
    const cx = Math.round(px / this.width),
      cz = Math.round(pz / this.width);
    if (
      !Number.isSafeInteger(cx) ||
      !Number.isSafeInteger(cz) ||
      Math.max(Math.abs(cx), Math.abs(cz)) > 1e7
    )
      throw RangeError('Invalid sector');
    const key = cx + ',' + cz;
    if (!Number.isFinite(vx) || !Number.isFinite(vz)) throw RangeError('Invalid velocity');
    if (this.last === key && !this.queue.length) return;
    const deadline = this.preloadMs === Infinity ? Infinity : performance.now() + this.preloadMs;
    if (this.last === key) return this.drain(deadline);
    this.last = '';
    this.queue.length = 0;
    const r = this.radius;
    const distance = (x: number, z: number) => Math.max(Math.abs(x - cx), Math.abs(z - cz));
    for (const [id, b] of this.active) {
      const d = distance(b.x, b.z);
      if (d > r + 1) {
        this.active.delete(id);
        b.value.dispose();
      } else if (b.near !== d <= 1) {
        b.value.detail?.(d <= 1);
        b.near = d <= 1;
      }
    }
    const queue = this.queue;
    for (let x = cx - r; x <= cx + r; x++)
      for (let z = cz - r; z <= cz + r; z++) {
        const id = x + ',' + z;
        if (!this.active.has(id))
          queue.push({
            id,
            x,
            z,
            near: distance(x, z) <= 1,
            score: distance(x, z) - 0.25 * ((x - cx) * Math.sign(vx) + (z - cz) * Math.sign(vz)),
          });
      }
    queue.sort((a, b) => Number(a.near) - Number(b.near) || b.score - a.score);
    this.last = key;
    this.drain(deadline);
  }
  dispose() {
    this.queue.length = 0;
    this.last = '';
    const errors: unknown[] = [];
    for (const b of this.active.values()) {
      try {
        b.value.dispose();
      } catch (e) {
        errors.push(e);
      }
    }
    this.active.clear();
    if (errors.length) throw new AggregateError(errors, 'Sector cleanup');
  }
}

/** A* on a bounded four-neighbour grid. Empty path means unreachable or over budget. */
export function route(
  start: [number, number],
  goal: [number, number],
  openCell: (x: number, z: number) => boolean,
  budget = 4096,
) {
  type Node = { x: number; z: number; g: number; f: number; prev?: Node };
  const path: [number, number][] = [];
  if (![...start, ...goal, budget].every(Number.isSafeInteger) || budget < 1 || budget > 100000)
    throw RangeError('Route bounds');
  const frontier: Node[] = [{ x: start[0], z: start[1], g: 0, f: 0 }],
    cost = new Map<string, number>();
  if (!openCell(...start) || !openCell(...goal)) return path;
  while (frontier.length && budget-- > 0) {
    frontier.sort((a, b) => b.f - a.f);
    const n = frontier.pop()!;
    if (n.x === goal[0] && n.z === goal[1]) {
      for (let p: Node | undefined = n; p; p = p.prev) path.push([p.x, p.z]);
      return path.reverse();
    }
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ] as const) {
      const x = n.x + dx,
        z = n.z + dz,
        id = x + ',' + z,
        g = n.g + 1;
      if (!openCell(x, z) || g >= (cost.get(id) ?? Infinity)) continue;
      cost.set(id, g);
      frontier.push({ x, z, g, f: g + Math.abs(x - goal[0]) + Math.abs(z - goal[1]), prev: n });
    }
  }
  return path;
}

export class Particles {
  readonly position: Float32Array;
  readonly velocity: Float32Array;
  readonly life: Float32Array;
  count = 0;
  private cursor = 0;
  constructor(readonly capacity: number) {
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 1e6)
      throw RangeError('Particle budget');
    this.position = new Float32Array(capacity * 3);
    this.velocity = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number) {
    if (!Number.isFinite(x + y + z + vx + vy + vz + life) || life <= 0)
      throw RangeError('Particle state');
    const i = this.count < this.capacity ? this.count++ : this.cursor++ % this.capacity;
    this.life[i] = life;
    const k = i * 3;
    this.position[k] = x;
    this.position[k + 1] = y;
    this.position[k + 2] = z;
    this.velocity[k] = vx;
    this.velocity[k + 1] = vy;
    this.velocity[k + 2] = vz;
  }
  step(dt: number, gravity = -9.81, drag = 0.1, floor = -Infinity) {
    if (
      !Number.isFinite(dt + gravity + drag) ||
      dt < 0 ||
      drag < 0 ||
      !(Number.isFinite(floor) || floor === -Infinity)
    )
      throw RangeError('Particle step');
    if (!this.count) return;
    const p = this.position,
      v = this.velocity,
      impulse = gravity * dt,
      d = Math.exp(-drag * dt);
    for (let i = this.count - 1; i >= 0; i--) {
      const k = i * 3;
      this.life[i] = this.life[i]! - dt;
      if (this.life[i]! <= 0) {
        const j = --this.count;
        if (j === i) continue;
        this.life[i] = this.life[j]!;
        p.copyWithin(k, j * 3, j * 3 + 3);
        v.copyWithin(k, j * 3, j * 3 + 3);
        continue;
      }
      // Preserve the Float32 rounding between impulse, drag and integration.
      v[k + 1] = v[k + 1]! + impulse;
      v[k] = v[k]! * d;
      v[k + 1] = v[k + 1]! * d;
      v[k + 2] = v[k + 2]! * d;
      p[k] = p[k]! + dt * v[k]!;
      p[k + 1] = p[k + 1]! + dt * v[k + 1]!;
      p[k + 2] = p[k + 2]! + dt * v[k + 2]!;
      if (p[k + 1]! < floor) {
        p[k + 1] = floor;
        v[k + 1] = Math.abs(v[k + 1]!) * 0.45;
      }
    }
  }
}
