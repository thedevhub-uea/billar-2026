export { VisualStream } from './streaming.js';
import type { Phase, Runtime } from './runtime.js';

interface Series {
  values: Float64Array;
  count: number;
  peak: number;
  over: number;
  peakAt: number;
}

/** Bounded timelines. Units belong to the channel (e.g. cpu.physicsMs, net.rxBytes). */
export class Profiler {
  enabled = true;
  private series = new Map<string, Series>();
  constructor(
    readonly capacity = 300,
    readonly budgets: Readonly<Record<string, number>> = {},
  ) {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 60000)
      throw RangeError('Samples');
  }
  clear() {
    this.series.clear();
  }
  record(name: string, value: number) {
    if (!this.enabled || !Number.isFinite(value)) return;
    let s = this.series.get(name);
    if (!s) {
      if (this.series.size >= 128 || !/^[a-zA-Z][\w.-]{0,62}$/.test(name))
        throw RangeError('Channel');
      s = {
        values: new Float64Array(this.capacity),
        count: 0,
        peak: -Infinity,
        peakAt: 0,
        over: 0,
      };
      this.series.set(name, s);
    }
    s.values[s.count++ % this.capacity] = value;
    if (value > s.peak) {
      s.peak = value;
      s.peakAt = performance.now();
    }
    if (Object.hasOwn(this.budgets, name) && value > this.budgets[name]!) s.over++;
  }
  measure<T>(name: string, work: () => T): T {
    if (!this.enabled) return work();
    const start = performance.now();
    try {
      return work();
    } finally {
      this.record(name, performance.now() - start);
    }
  }
  attach(runtime: Runtime) {
    const off = runtime.timings.on(({ phase, ms }: { phase: Phase; ms: number }) =>
      this.record('cpu.' + phase, ms),
    );
    runtime.defer(off);
    return off;
  }
  samples(name: string) {
    const s = this.series.get(name);
    if (!s) return [];
    const size = Math.min(this.capacity, s.count);
    return Array.from({ length: size }, (_, i) => s.values[(s.count - size + i) % this.capacity]!);
  }
  /** Latest value on the runtime clock without copying or sorting the ring. */
  latest(name: string) {
    const s = this.series.get(name);
    return s?.values[(s.count - 1) % this.capacity];
  }
  report() {
    return Array.from(this.series, ([name, s]) => {
      const a = this.samples(name).sort((a, b) => a - b);
      const q = (p: number) => a[Math.ceil(a.length * p) - 1]!;
      return {
        name,
        count: s.count,
        p50: q(0.5),
        p90: q(0.9),
        p95: q(0.95),
        p99: q(0.99),
        peak: s.peak,
        peakAt: s.peakAt,
        over: s.over,
        budget: this.budgets[name] ?? null,
      };
    });
  }
  export(format: 'csv' | 'json') {
    const rows = this.report();
    if (format === 'json')
      return JSON.stringify(rows.map((r) => ({ ...r, samples: this.samples(r.name) })));
    return rows.length
      ? [Object.keys(rows[0]!).join(','), ...rows.map((r) => Object.values(r).join(','))].join('\n')
      : '';
  }
}

export interface Pressure {
  frame: number;
  cpu: number;
  gpu?: number;
  draws?: number;
  particles?: number;
  streaming?: number;
  heapRatio?: number;
  lights?: number;
  shadows?: number;
}
export class QualityManager {
  private bad = 0;
  private good = 0;
  private cooldown = 0;
  readonly levels = { detail: 1, scale: 1, particles: 1, lighting: 1 };
  readonly locked = new Set<keyof QualityManager['levels']>();
  constructor(
    readonly fps = 60,
    readonly limits = { draws: 500, particles: 50000, streaming: 2, lights: 12, shadows: 3 },
  ) {
    if (!(fps >= 15 && fps <= 240)) throw RangeError('Target');
  }
  sample(p: Pressure) {
    if (this.cooldown > 0) {
      this.cooldown--;
      return;
    }
    const target = 1000 / this.fps,
      gpu = p.gpu ?? 0;
    const over =
      (p.draws ?? 0) > this.limits.draws ||
      (p.streaming ?? 0) > this.limits.streaming ||
      (p.heapRatio ?? 0) > 0.8;
    const lit = (p.lights ?? 0) > this.limits.lights || (p.shadows ?? 0) > this.limits.shadows;
    const fx = (p.particles ?? 0) > this.limits.particles;
    const work = Math.max(gpu, p.cpu);
    const slow = over || fx || lit || work > target * 1.08 || p.frame > target * 1.2;
    this.bad = slow ? this.bad + 1 : 0;
    this.good = !slow && work < target * 0.7 && p.frame < target * 1.07 ? this.good + 1 : 0;
    const recover = this.good >= 180;
    if (!recover && this.bad < 12) return;
    const choices: (keyof typeof this.levels)[] = recover
      ? ['scale', 'detail', 'lighting', 'particles']
      : fx
        ? ['particles', 'detail']
        : lit
          ? ['lighting', 'detail']
          : !over && gpu > p.cpu && gpu > target
            ? ['scale', 'lighting', 'particles']
            : ['detail', 'particles'];
    for (const key of choices) {
      if (this.locked.has(key)) continue;
      const next = Math.max(0.5, Math.min(1, this.levels[key] + (recover ? 0.125 : -0.125)));
      if (next === this.levels[key]) continue;
      this.levels[key] = next;
      this.good = this.bad = 0;
      this.cooldown = 90;
      return key;
    }
  }
}

/** A Schmitt trigger in screen pixels. Camera jumps apply immediately. */
export function highDetail(pixels: number, wasHigh: boolean, threshold = 64, margin = 0.15) {
  if (!(threshold > 0 && margin >= 0 && margin < 1 && pixels >= 0)) throw RangeError('LOD');
  return pixels >= threshold * (wasHigh ? 1 - margin : 1 + margin);
}

interface Job<I, O> {
  id: number;
  input: I;
  priority: number;
  transfer: Transferable[];
  finish: (error?: Error, output?: O) => void;
  start: number;
  worker?: Worker;
}
/** Workers receive {id,input} and reply {id,output} or {id,error}. One job per worker. */
export class WorkerPool<I, O> {
  private priorityRuns = 0;
  private idle: Worker[] = [];
  private queue: Job<I, O>[] = [];
  private active = new Set<Job<I, O>>();
  private closed = false;
  private id = 0;
  constructor(
    private create: () => Worker,
    readonly concurrency = 2,
    readonly capacity = 32,
    readonly profiler?: Profiler,
  ) {
    if (
      !Number.isInteger(concurrency) ||
      concurrency < 1 ||
      concurrency > 16 ||
      !Number.isInteger(capacity) ||
      capacity < concurrency ||
      capacity > 4096
    )
      throw RangeError('Pool bounds');
  }
  get pending() {
    return this.queue.length + this.active.size;
  }
  run(
    input: I,
    options: {
      signal?: AbortSignal;
      transfer?: Transferable[];
      priority?: number;
      timeout?: number;
    } = {},
  ) {
    const { signal, priority = 0, timeout = 5000, transfer = [] } = options;
    return new Promise<O>((resolve, reject) => {
      if (this.closed || this.pending >= this.capacity) throw Error('Pool unavailable');
      if (!Number.isFinite(priority) || !(timeout > 0 && timeout <= 60000)) throw RangeError('Job');
      signal?.throwIfAborted();
      let done = false;
      const cancel = () => job.finish(new DOMException('Cancelled', 'AbortError'));
      const timer = setTimeout(() => job.finish(Error('Job timeout')), timeout);
      const job: Job<I, O> = {
        id: ++this.id,
        input,
        priority,
        transfer,
        start: performance.now(),
        finish: (error, output) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          signal?.removeEventListener('abort', cancel);
          this.active.delete(job);
          if (!job.worker) {
            const index = this.queue.indexOf(job);
            if (index >= 0) this.queue.splice(index, 1);
          }
          const w = job.worker;
          if (w) {
            w.onmessage = w.onerror = w.onmessageerror = null;
            if (error || this.closed) w.terminate();
            else this.idle.push(w);
          }
          if (error) reject(error);
          else resolve(output!);
          this.profiler?.record('worker.total', performance.now() - job.start);
          queueMicrotask(() => this.drain());
        },
      };
      signal?.addEventListener('abort', cancel, { once: true });
      this.queue.push(job);
      // Stable insertion avoids re-sorting the whole queue on each arrival.
      let index = this.queue.length - 1;
      while (index > 0 && this.queue[index - 1]!.priority < priority) {
        this.queue[index] = this.queue[index - 1]!;
        index--;
      }
      this.queue[index] = job;
      this.drain();
    });
  }
  private drain() {
    while (!this.closed && this.queue.length && this.active.size < this.concurrency) {
      // Give the oldest queued request one slot per eight contested admissions.
      let pick = 0;
      if (this.queue.length === 1) this.priorityRuns = 0;
      else if (++this.priorityRuns >= 8) {
        this.priorityRuns = 0;
        for (let i = 1; i < this.queue.length; i++)
          if (this.queue[i]!.id < this.queue[pick]!.id) pick = i;
      }
      const job = this.queue.splice(pick, 1)[0]!;
      this.active.add(job);
      try {
        const w = (job.worker = this.idle.pop() ?? this.create());
        this.profiler?.record('worker.queue', performance.now() - job.start);
        w.onerror = w.onmessageerror = () => job.finish(Error('Worker failure'));
        w.onmessage = ({ data }) => {
          if (data?.id !== job.id || data.error || !Object.hasOwn(data, 'output'))
            job.finish(Error('Invalid worker response'));
          else job.finish(undefined, data.output);
        };
        const start = this.profiler?.enabled ? performance.now() : undefined;
        w.postMessage({ id: job.id, input: job.input }, job.transfer);
        if (start !== undefined) this.profiler!.record('worker.submit', performance.now() - start);
      } catch (e) {
        job.finish(e instanceof Error ? e : Error('Worker unavailable'));
      }
    }
  }
  dispose() {
    this.closed = true;
    for (const job of [...this.active, ...this.queue]) job.finish(Error('Pool closed'));
    for (const w of this.idle) w.terminate();
    this.idle.length = 0;
  }
}
