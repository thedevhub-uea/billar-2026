import type { EntityState } from './protocol.js';

/** Fixed server ticks only. The caller validates whether the action may use rewind. */
export class TickHistory {
  private frames: { tick: number; states: Map<number, EntityState> }[] = [];
  constructor(readonly ticks: number) {
    if (!Number.isInteger(ticks) || ticks < 1 || ticks > 120) throw RangeError('History horizon');
  }
  capture(tick: number, states: Iterable<EntityState>) {
    if (!Number.isSafeInteger(tick) || tick < 0 || tick <= (this.frames.at(-1)?.tick ?? -1))
      throw RangeError('History clock');
    const copy = new Map<number, EntityState>();
    for (const state of states) {
      if (copy.size >= 256) throw RangeError('History capacity');
      copy.set(state.id, { ...state });
    }
    this.frames.push({ tick, states: copy });
    while (this.frames[0]!.tick < tick - this.ticks) this.frames.shift();
  }
  sample(id: number, requested: number, now: number, allowed = this.ticks) {
    if (
      !Number.isSafeInteger(requested) ||
      !Number.isSafeInteger(allowed) ||
      allowed < 0 ||
      now !== this.frames.at(-1)?.tick ||
      requested > now ||
      now - requested > Math.min(this.ticks, allowed)
    )
      return;
    const item = this.frames.find((frame) => frame.tick === requested)?.states.get(id);
    return item && { ...item };
  }
}

/** Bucket edges include the exit margin, so nine bucket visits cover the full radius. */
export class InterestGrid<T extends { state: EntityState }> {
  private buckets = new Map<string, T[]>();
  constructor(readonly width: number) {
    if (!(width > 0 && Number.isFinite(width))) throw RangeError('Interest grid');
  }
  rebuild(peers: Iterable<T>) {
    this.buckets.clear();
    for (const peer of peers) {
      const key =
        Math.floor(peer.state.x / this.width) + ',' + Math.floor(peer.state.z / this.width);
      let list = this.buckets.get(key);
      if (!list) {
        list = [];
        this.buckets.set(key, list);
      }
      list.push(peer);
    }
  }
  *around(state: EntityState) {
    const x = Math.floor(state.x / this.width),
      z = Math.floor(state.z / this.width);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const list = this.buckets.get(x + i + ',' + (z + j));
        if (list) yield* list;
      }
  }
}
