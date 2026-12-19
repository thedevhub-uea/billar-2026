import { Vector3, type Camera } from 'three';

export function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function countTo(from: number, to: number, progress: number) {
  return progress >= 1 ? to : Math.round(from + (to - from) * ease(progress));
}

export type Clip<T> = { id: string; start: number; end: number; priority: number; data: T };
/** Stateless sampling permits seeks, slow playback and missed frames. First writer wins ties. */
export class Director<T> {
  private clips = new Map<string, Clip<T>>();
  add(clip: Clip<T>) {
    if (
      this.clips.has(clip.id) ||
      !(clip.start < clip.end) ||
      ![clip.start, clip.end, clip.priority].every(Number.isFinite)
    )
      return false;
    this.clips.set(clip.id, clip);
    return true;
  }
  sample(time: number) {
    let best: Clip<T> | undefined;
    for (const clip of this.clips.values()) {
      if (clip.start <= time && time < clip.end && (!best || clip.priority > best.priority))
        best = clip;
    }
    return best && { ...best, progress: (time - best.start) / (best.end - best.start) };
  }
  cancel() {
    this.clips.clear();
  }
}

/** Frame pacing is an effects budget signal, not a GPU time estimate. */
export class EffectsBudget {
  private samples: number[] = [];
  private cooldown = 0;
  private headroom = 0;
  private pressure = 0;
  get level() {
    return this.pressure;
  }
  sample(ms: number, target = 1000 / 60) {
    if (!Number.isFinite(ms) || ms <= 0 || ms > 250) return this.level;
    if (this.cooldown > 0) {
      this.cooldown--;
      return this.level;
    }
    this.samples.push(ms / target);
    if (this.samples.length === 90) {
      const p95 = this.samples.sort((a, b) => a - b)[85]!;
      this.samples.length = 0;
      this.headroom = p95 < 1.09 ? this.headroom + 1 : 0;
      const step = p95 > 1.3 ? 1 : this.headroom >= 3 ? -1 : 0;
      if (step) {
        this.pressure = Math.max(0, Math.min(3, this.pressure + step));
        this.headroom = 0;
        this.cooldown = 90;
      }
    }
    return this.level;
  }
  allowance(max: number, priority = 0) {
    return Math.max(0, Math.floor(max * (1 - Math.max(0, this.level - priority) / 3)));
  }
}

/** CSS pixels relative to the viewport element. */
export function screenAnchor(point: Vector3, camera: Camera, width: number, height: number) {
  const p = point.clone().project(camera);
  if (!(Math.abs(p.z) <= 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1)) return null;
  return { x: ((1 + p.x) * width) / 2, y: ((1 - p.y) * height) / 2 };
}

/** Retain a bounded set of pooled object IDs per container, evicting oldest first. */
export class CosmeticPool {
  private ids = new Map<number, number[]>();
  constructor(readonly limit: number) {
    if (!Number.isSafeInteger(limit) || limit < 1) throw Error('Invalid pool capacity');
  }
  add(group: number, id: number) {
    this.remove(id);
    const ids = this.ids.get(group) ?? [];
    this.ids.set(group, ids);
    ids.push(id);
    return ids.length > this.limit ? ids.shift() : undefined;
  }
  remove(id: number) {
    for (const [key, ids] of this.ids) {
      const index = ids.indexOf(id);
      if (index >= 0) ids.splice(index, 1);
      if (!ids.length) this.ids.delete(key);
    }
  }
  clear() {
    this.ids.clear();
  }
}

/** Schedule subdivisions on the audio clock with a bounded lookahead. */
export class MusicClock<T> {
  private next = 0;
  private beat = 0;
  private playing: T;
  constructor(
    public state: T,
    readonly bpm = 90,
    readonly stepsPerBar = 8,
  ) {
    if (!(
      bpm > 0 &&
      bpm <= 600 &&
      Number.isInteger(stepsPerBar) &&
      stepsPerBar > 0 &&
      stepsPerBar <= 64
    ))
      throw Error('Invalid tempo');
    this.playing = state;
  }
  update(now: number, play: (state: T, beat: number, time: number) => void) {
    if (!Number.isFinite(now)) return;
    if (this.next < now - 0.2) this.next = now;
    while (this.next < now + 0.12) {
      if (this.beat % this.stepsPerBar === 0) this.playing = this.state;
      play(this.playing, this.beat++, Math.max(now, this.next));
      this.next += 240 / this.bpm / this.stepsPerBar;
    }
  }
}
