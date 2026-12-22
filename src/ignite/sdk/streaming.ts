import type { Profiler } from './performance.js';
interface Lease {
  dispose(): void;
}
interface Cell<T> {
  abort: AbortController;
  data?: { value: T };
  lease?: Lease;
}
/** Prepare asynchronously, install on the caller's frame budget. Keep collision-critical
 * sectors in Sectors until their replacements are ready. Each key owns one lease. */
export class VisualStream<T> {
  private live = new Map<string, Cell<T>>();
  private order: string[] = [];
  private closed = false;
  errors = 0;
  get count() {
    return this.live.size;
  }
  get pending() {
    let n = 0;
    for (const entry of this.live.values()) if (!entry.lease) n++;
    return n;
  }
  constructor(
    readonly limit: number,
    private prepare: (key: string, signal: AbortSignal, priority: number) => Promise<T>,
    private mount: (key: string, data: T) => Lease,
    private drop: (data: T) => void,
    private profiler?: Profiler,
  ) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 4096)
      throw RangeError('Streaming capacity');
  }
  update(keys: readonly string[]) {
    if (this.closed) throw Error('Stream closed');
    const next = new Set(keys.slice(0, this.limit));
    this.order = [...next];
    for (const [key, cell] of this.live)
      if (!next.has(key)) {
        this.live.delete(key);
        cell.abort.abort();
        if (cell.data) this.drop(cell.data.value);
        cell.lease?.dispose();
      }
    for (const [i, key] of this.order.entries()) {
      if (this.live.has(key)) continue;
      const cell: Cell<T> = { abort: new AbortController() };
      this.live.set(key, cell);
      const start = performance.now();
      void Promise.resolve()
        .then(() => {
          cell.abort.signal.throwIfAborted();
          return this.prepare(key, cell.abort.signal, this.limit - i);
        })
        .then(
          (data) => {
            if (cell.abort.signal.aborted) this.drop(data);
            else {
              cell.data = { value: data };
              this.profiler?.record('stream.prepare', performance.now() - start);
            }
          },
          () => {
            if (!cell.abort.signal.aborted) {
              this.live.delete(key);
              this.errors++;
            }
          },
        );
    }
  }
  commit(budgetMs = 2, max = 2) {
    if (!(budgetMs > 0 && Number.isFinite(budgetMs)) || !Number.isInteger(max) || max < 1)
      throw RangeError('Commit budget');
    const start = performance.now();
    let n = 0;
    for (const key of this.order) {
      const cell = this.live.get(key);
      if (!cell?.data) continue;
      const data = cell.data.value;
      cell.data = undefined;
      try {
        cell.lease = this.mount(key, data);
      } catch (error) {
        this.drop(data);
        this.live.delete(key);
        this.errors++;
        throw error;
      }
      if (++n >= max || performance.now() - start >= budgetMs) break;
    }
    if (n) this.profiler?.record('stream.commit', performance.now() - start);
    return n;
  }
  dispose() {
    if (!this.closed) {
      this.update([]);
      this.closed = true;
    }
  }
}
