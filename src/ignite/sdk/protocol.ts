export const protocol = 1 as const;
export type Motion = { seq: number; x: number; z: number };
export type ClientMessage =
  | { type: 'hello'; room: string; ticket?: string; create?: boolean; secret?: string }
  | ({ type: 'move' } & Motion)
  | { type: 'action'; seq: number; data: unknown }
  | { type: 'ping'; time: number }
  | { type: 'ready'; ready: boolean }
  | { type: 'leave' };
export type EntityState = {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  angle: number;
  score: number;
};
export type Frame = {
  type: 'snapshot' | 'delta';
  tick: number;
  base: number;
  ack: number;
  entities: EntityState[];
  removed: number[];
};
export type ServerMessage =
  | Frame
  | {
      type: 'welcome';
      seat: number;
      id: number;
      hz: number;
      ticket: string;
      room: string;
      tick: number;
    }
  | { type: 'pong'; time: number; tick: number }
  | { type: 'event'; tick: number; data: unknown }
  | { type: 'error'; code: string };
export function encode(message: ClientMessage | ServerMessage) {
  return JSON.stringify({ v: protocol, ...message });
}
const uint = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
const bounded = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1;
export function parseClient(text: string): ClientMessage | undefined {
  if (text.length > 2048) return;
  try {
    const m = JSON.parse(text);
    if (m?.v !== protocol) return;
    const only = (...keys: string[]) =>
      Object.keys(m).every((k) => k === 'type' || k === 'v' || keys.includes(k));
    switch (m.type) {
      case 'hello':
        if (
          only('room', 'ticket', 'create', 'secret') &&
          typeof m.room === 'string' &&
          /^[a-z0-9-]{1,32}$/.test(m.room) &&
          (m.ticket === undefined ||
            (typeof m.ticket === 'string' && /^[a-f0-9-]{36}$/.test(m.ticket))) &&
          (m.create === undefined || typeof m.create === 'boolean') &&
          (m.secret === undefined ||
            (typeof m.secret === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(m.secret)))
        )
          return m;
        break;
      case 'move':
        if (only('seq', 'x', 'z') && uint(m.seq) && bounded(m.x) && bounded(m.z)) return m;
        break;
      case 'action':
        if (only('seq', 'data') && uint(m.seq) && Object.hasOwn(m, 'data')) return m;
        break;
      case 'ping':
        if (only('time') && uint(m.time)) return m;
        break;
      case 'ready':
        if (only('ready') && typeof m.ready === 'boolean') return m;
        break;
      case 'leave':
        if (only()) return m;
    }
  } catch {
    /* Reject malformed JSON at the transport boundary. */
  }
}

export function parseServer(text: string): ServerMessage | undefined {
  if (text.length > 65536) return;
  try {
    const m = JSON.parse(text);
    if (m?.v !== protocol) return;
    if (m.type === 'error' && typeof m.code === 'string') return m;
    if (!uint(m.tick)) return;
    if (
      m.type === 'welcome' &&
      uint(m.seat) &&
      uint(m.id) &&
      typeof m.ticket === 'string' &&
      typeof m.room === 'string' &&
      uint(m.hz) &&
      m.hz > 0 &&
      m.hz <= 120
    )
      return m;
    if (m.type === 'pong' && uint(m.time)) return m;
    if (m.type === 'event' && Object.hasOwn(m, 'data')) return m;
    if (
      (m.type === 'snapshot' || m.type === 'delta') &&
      uint(m.ack) &&
      uint(m.base) &&
      Array.isArray(m.removed) &&
      m.removed.length <= 256 &&
      m.removed.every(uint) &&
      Array.isArray(m.entities) &&
      m.entities.length <= 256 &&
      m.entities.every(
        (e: EntityState) =>
          uint(e.id) && uint(e.score) && [e.x, e.z, e.vx, e.vz, e.angle].every(Number.isFinite),
      )
    )
      return m;
  } catch {
    /* Ignore invalid frames. */
  }
}
export type Controller = (state: EntityState, input: Motion, dt: number) => void;
export const move: Controller = (p, m, dt) => {
  const scale = 6 / Math.max(1, Math.hypot(m.x, m.z));
  p.vx = m.x * scale;
  p.vz = m.z * scale;
  if (m.x || m.z) p.angle = Math.atan2(m.x, m.z);
  p.x = Math.min(512, Math.max(-512, p.x + p.vx * dt));
  p.z = Math.min(512, Math.max(-512, p.z + p.vz * dt));
};

/** Ordered WebSocket deltas. A missing base requires a new keyframe. */
export class Prediction {
  readonly entities = new Map<number, EntityState>();
  private pending: Motion[] = [];
  private frames: { tick: number; states: Map<number, EntityState> }[] = [];
  tick = -1;
  seq = 0;
  corrections = 0;
  constructor(
    readonly id: number,
    readonly hz = 30,
    private control: Controller = move,
  ) {}
  input(x: number, z: number) {
    const local = this.entities.get(this.id);
    if (!local || this.pending.length >= 64 || !bounded(x) || !bounded(z)) return;
    const motion = { seq: ++this.seq, x, z };
    this.pending.push(motion);
    this.control(local, motion, 1 / this.hz);
    return motion;
  }
  apply(frame: Frame) {
    if (frame.tick <= this.tick || (frame.type === 'delta' && this.tick !== frame.base))
      return false;
    const previous = this.entities.get(this.id);
    const states = new Map(frame.type === 'snapshot' ? [] : this.frames.at(-1)?.states);
    for (const id of frame.removed) states.delete(id);
    for (const e of frame.entities) states.set(e.id, { ...e });
    if (!states.has(this.id) || states.size > 256) return false;
    this.frames.push({ tick: frame.tick, states });
    if (this.frames.length > 32) this.frames.shift();
    this.entities.clear();
    for (const [id, e] of states) this.entities.set(id, { ...e });
    this.tick = frame.tick;
    this.seq = Math.max(this.seq, frame.ack);
    this.pending = this.pending.filter((m) => m.seq > frame.ack);
    const local = this.entities.get(this.id)!;
    for (const input of this.pending) this.control(local, input, 1 / this.hz);
    if (previous && Math.hypot(previous.x - local.x, previous.z - local.z) > 0.001)
      this.corrections++;
    return true;
  }
  sample(id: number, tick: number) {
    const current = this.entities.get(id);
    if (!current || id === this.id) return current;
    const b = this.frames.find((f) => f.tick >= tick);
    let a: typeof b;
    for (const f of this.frames) {
      if (f.tick > tick) break;
      a = f;
    }
    const from = a?.states.get(id),
      to = b?.states.get(id);
    if (!a || !from) return to ?? current;
    if (!b) {
      const t = Math.min(2, Math.max(0, tick - a.tick)) / this.hz;
      return { ...from, x: from.x + from.vx * t, z: from.z + from.vz * t };
    }
    if (!to || a === b || Math.hypot(to.x - from.x, to.z - from.z) > 5) return to ?? current;
    const u = (tick - a.tick) / (b.tick - a.tick),
      d = to.angle - from.angle;
    const lerp = (x: number, y: number) => x + (y - x) * u;
    return {
      ...from,
      x: lerp(from.x, to.x),
      z: lerp(from.z, to.z),
      vx: lerp(from.vx, to.vx),
      vz: lerp(from.vz, to.vz),
      angle: from.angle + u * Math.atan2(Math.sin(d), Math.cos(d)),
    };
  }
}
