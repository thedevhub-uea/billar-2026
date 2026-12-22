import { Entities } from '../../src/ignite/sdk/entities';
import { describe, it, expect, vi } from 'vitest';
import { Profiler, QualityManager, WorkerPool, highDetail } from '../../src/ignite/sdk/performance';
import { Runtime } from '../../src/ignite/sdk/runtime';
import { Three as T, boxInstances } from '../../src/ignite/sdk/graphics';

describe('Optional performance services', () => {
  it('detaches broad scene trees with removal events', () => {
    const set = new Entities();
    const first = set.add({ components: {} });
    const removed = vi.fn();
    first.addEventListener('removed', removed);
    for (let i = 0; i < 5000; i++) set.add({ components: {} });
    set.dispose();
    expect(removed).toHaveBeenCalledOnce();
    expect(first.parent).toBeNull();
    expect(set.root.children).toHaveLength(0);
  });
  it('bounds time series, separates counters and detaches runtime observers', () => {
    const p = new Profiler(3, { frame: 10 });
    const r = new Runtime();
    const detach = p.attach(r);
    r.on('fixed', () => {});
    r.advance(1 / 60);
    detach();
    for (const x of [30, 1, 6, 12]) p.record('frame', x);
    expect(p.samples('frame')).toEqual([1, 6, 12]);
    expect(p.report()[1]).toMatchObject({ p50: 6, p95: 12, over: 2, peak: 30 });
    expect(p.export('csv')).toContain('cpu.fixed,1');
    p.enabled = false;
    p.record('frame', 40);
    expect(JSON.parse(p.export('json'))[1].peak).toBe(30);
    expect(r.timings.size).toBe(0);
  });
  it('keeps CPU stalls from reducing resolution and honors hysteresis', () => {
    const q = new QualityManager();
    const drive = (cpu: number, gpu?: number) => {
      for (let i = 0; i < 12; i++) q.sample({ frame: 25, cpu, gpu });
    };
    drive(24);
    expect(q.levels.scale).toBe(1);
    expect(q.levels.detail).toBeLessThan(1);
    drive(2, 30);
    expect(q.levels.scale).toBe(1);
    for (let i = 0; i < 10; i++) drive(2, 30);
    expect(q.levels.scale).toBeLessThan(1);
    q.locked.add('scale');
    const scale = q.levels.scale;
    for (let i = 0; i < 1000; i++) q.sample({ frame: 12, cpu: 1, gpu: 1 });
    expect(q.levels.scale).toBe(scale);
    expect(highDetail(64, false)).toBe(false);
    expect(highDetail(64, true)).toBe(true);
  });
  it('retains the mesh extent and instance colours at extreme positions', () => {
    const m = boxInstances(
      [{ position: [1000, 0, -5], size: [1, 2, 3], color: 0xabcdef }],
      new T.BoxGeometry(),
    );
    const c = new T.Color();
    m.getColorAt(0, c);
    expect(c.getHex()).toBe(0xabcdef);
    expect(m.boundingSphere?.containsPoint(new T.Vector3(1000, 1, -5))).toBe(true);
  });
  it('reuses workers, honors priority and aborts in-flight work', async () => {
    const order: number[] = [];
    const terminate = vi.fn();
    const create = vi.fn(
      () =>
        ({
          terminate,
          onmessage: (_e: unknown) => {},
          postMessage(
            this: { onmessage?: (e: unknown) => void },
            { id, input }: { id: number; input: number },
          ) {
            order.push(input);
            queueMicrotask(() => this.onmessage?.({ data: { id, output: input } }));
          },
        }) as unknown as Worker,
    );
    const pool = new WorkerPool<number, number>(create, 1, 3);
    const a = [pool.run(1), pool.run(2), pool.run(3, { priority: 1 })];
    await expect(pool.run(4)).rejects.toThrow();
    expect(await Promise.all(a)).toEqual([1, 2, 3]);
    expect(order).toEqual([1, 3, 2]);
    expect(create).toHaveBeenCalledTimes(1);
    const controller = new AbortController();
    const task = pool.run(5, { signal: controller.signal });
    controller.abort();
    await expect(task).rejects.toThrow();
    expect(terminate).toHaveBeenCalledTimes(1);
    await pool.run(6);
    pool.dispose();
    expect(terminate).toHaveBeenCalledTimes(2);
    expect(pool.pending).toBe(0);
  });
  it('reserves an admission for older jobs in a stream of high priorities', async () => {
    const order: number[] = [];
    const p = new Profiler();
    const pool = new WorkerPool<number, number>(
      () =>
        ({
          terminate() {},
          postMessage(
            this: { onmessage: (event: unknown) => void },
            { id, input }: { id: number; input: number },
          ) {
            order.push(input);
            queueMicrotask(() => this.onmessage({ data: { id, output: input } }));
          },
        }) as unknown as Worker,
      1,
      32,
      p,
    );
    await Promise.all(Array.from({ length: 16 }, (_, i) => pool.run(i, { priority: i })));
    expect(order.slice(0, 3)).toEqual([0, 15, 14]);
    expect(order[8]).toBe(1);
    expect(p.latest('worker.submit')).toBeGreaterThanOrEqual(0);
    expect(p.latest('unseen')).toBeUndefined();
    pool.dispose();
  });
  it('releases timed-out and queued jobs', async () => {
    const pool = new WorkerPool(
      () => ({ postMessage() {}, terminate() {} }) as unknown as Worker,
      1,
    );
    await expect(pool.run(1, { timeout: 5 })).rejects.toThrow('timeout');
    const pending = [pool.run(1), pool.run(2)];
    pool.dispose();
    expect((await Promise.allSettled(pending)).every((x) => x.status === 'rejected')).toBe(true);
  });
});
