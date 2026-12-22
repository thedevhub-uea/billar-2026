export type Cleanup = () => void;
export type Phase =
  'input' | 'fixed' | 'physics' | 'gameplay' | 'animation' | 'late' | 'render' | 'maintenance';
type System = (seconds: number, alpha: number) => void;
export interface PhysicsBackend {
  step(dt: number): void;
  dispose(): void;
}
export type Plugin = (runtime: Runtime) => Cleanup | void;

export class Lifetime {
  private cleanups: Cleanup[] = [];
  destroyed = false;
  defer(cleanup: Cleanup) {
    if (this.destroyed) throw Error('Lifetime ended');
    this.cleanups.push(cleanup);
  }
  own<T extends { dispose(): void }>(value: T) {
    this.defer(() => value.dispose());
    return value;
  }
  dispose() {
    if (this.destroyed) return;
    this.destroyed = true;
    const errors: unknown[] = [];
    for (const cleanup of this.cleanups.reverse())
      try {
        cleanup();
      } catch (e) {
        errors.push(e);
      }
    this.cleanups.length = 0;
    if (errors.length) throw new AggregateError(errors, 'Cleanup failed');
  }
}
export class Events<T> {
  private listeners = new Set<(event: T) => void>();
  get size() {
    return this.listeners.size;
  }
  on(fn: (event: T) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  emit(event: T) {
    for (const listener of this.listeners) listener(event);
  }
  clear() {
    this.listeners.clear();
  }
}

export class Runtime extends Lifetime {
  readonly errors = new Events<{ phase: Phase; cause: unknown }>();
  readonly timings = new Events<{ phase: Phase; ms: number }>();
  private systems = new Map<Phase, System[]>();
  private accumulated = 0;
  private running = false;
  tick = 0;
  droppedSeconds = 0;
  paused = false;
  scale = 1;
  constructor(
    readonly dt = 1 / 60,
    readonly maxSteps = 6,
  ) {
    super();
    if (
      !Number.isFinite(dt) ||
      dt <= 0 ||
      !Number.isSafeInteger(maxSteps) ||
      maxSteps < 1 ||
      maxSteps > 256
    )
      throw RangeError('Invalid timestep');
    this.defer(() => {
      this.systems.clear();
      this.errors.clear();
      this.timings.clear();
    });
  }
  use(plugin: Plugin) {
    if (this.destroyed) throw Error('Runtime disposed');
    const stop = plugin(this);
    if (stop) this.defer(stop);
    return this;
  }
  simulate(backend: PhysicsBackend) {
    this.own(backend);
    this.on('physics', (dt) => backend.step(dt));
    return this;
  }
  on(phase: Phase, system: System): Cleanup {
    if (this.destroyed) throw Error('Runtime disposed');
    this.systems.set(phase, [...(this.systems.get(phase) ?? []), system]);
    return () => {
      if (!this.destroyed)
        this.systems.set(
          phase,
          this.systems.get(phase)!.filter((fn) => fn !== system),
        );
    };
  }
  after(seconds: number, fn: Cleanup) {
    if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('Invalid delay');
    const stop = this.on('fixed', (dt) => {
      seconds -= dt;
      if (seconds <= 1e-12) {
        stop();
        fn();
      }
    });
    return stop;
  }
  private run(phase: Phase, dt: number, alpha = 0) {
    const list = this.systems.get(phase);
    if (!list) return;
    const start = this.timings.size ? performance.now() : undefined;
    try {
      for (const fn of list) {
        if (this.destroyed) break;
        fn(dt, alpha);
      }
    } catch (cause) {
      // A failing callback may already have changed the world. Never replay
      // the interrupted backlog after the owner has repaired and resumed it.
      this.droppedSeconds += this.accumulated;
      this.accumulated = 0;
      this.paused = true;
      this.errors.emit({ phase, cause });
      throw cause;
    } finally {
      if (start !== undefined) this.timings.emit({ phase, ms: performance.now() - start });
    }
  }
  advance(elapsed: number) {
    if (this.running) throw Error('Reentrant frame');
    this.running = true;
    try {
      this.updateFrame(elapsed);
    } finally {
      this.running = false;
    }
  }
  private updateFrame(elapsed: number) {
    if (this.destroyed || this.paused) return;
    const scaled = elapsed * this.scale;
    if (!Number.isFinite(scaled) || elapsed < 0 || this.scale < 0) throw RangeError('Invalid time');
    const time = Math.min(scaled, this.dt * this.maxSteps);
    this.droppedSeconds += scaled - time;
    this.run('input', time);
    this.accumulated += time;
    for (
      let n = 0;
      n < this.maxSteps && this.accumulated >= this.dt * (1 - 1e-10) && !this.destroyed;
      n++
    ) {
      this.run('fixed', this.dt);
      if (this.destroyed) return;
      this.run('physics', this.dt);
      this.accumulated = Math.max(0, this.accumulated - this.dt);
      this.tick++;
    }
    const alpha = this.accumulated / this.dt;
    this.run('gameplay', time, alpha);
    this.run('animation', time, alpha);
    this.run('late', time, alpha);
    this.run('render', time, alpha);
    this.run('maintenance', time, alpha);
  }
}

export function random(seed = 87) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

type Entry<T> = { refs: number; value: Promise<T>; abort: AbortController };
export class Resources<T> {
  private items = new Map<string, Entry<T>>();
  private closed = false;
  constructor(
    private load: (key: string, signal: AbortSignal) => Promise<T>,
    private destroy: (asset: T) => void,
  ) {}
  acquire(key: string) {
    if (this.closed) throw Error('Cache disposed');
    let entry = this.items.get(key);
    if (!entry) {
      const abort = new AbortController();
      const value = this.load(key, abort.signal);
      entry = { refs: 0, value, abort };
      this.items.set(key, entry);
      void value.catch(() => {
        if (this.items.get(key) === entry) this.items.delete(key);
      });
    }
    entry.refs++;
    let released = false;
    return {
      value: entry.value,
      release: () => {
        if (released) return;
        released = true;
        if (--entry.refs === 0 && this.items.get(key) === entry) this.drop(key, entry);
      },
    };
  }
  private drop(key: string, entry: Entry<T>) {
    this.items.delete(key);
    entry.abort.abort();
    void entry.value.then(
      (v) => this.destroy(v),
      () => {},
    );
  }
  dispose() {
    this.closed = true;
    for (const [key, e] of this.items) this.drop(key, e);
  }
}
