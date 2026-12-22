import { Worker } from 'node:worker_threads';
export function turnPool(url, capacity = 2, limit = 10000) {
  let failures = 0;
  const workers = new Set(),
    idle = [],
    pending = new Map();
  function discard(w) {
    if (!workers.delete(w)) return;
    const i = idle.indexOf(w);
    if (i >= 0) idle.splice(i, 1);
    const job = pending.get(w);
    pending.delete(w);
    if (job) {
      failures++;
      clearTimeout(job.timer);
      job.reject(Error('Worker failed'));
    }
    void w.terminate();
  }
  function spawn() {
    const worker = new Worker(url, { resourceLimits: { maxOldGenerationSizeMb: 128 } });
    workers.add(worker);
    worker.once('error', () => discard(worker));
    worker.once('exit', () => discard(worker));
    worker.on('message', (value) => {
      const job = pending.get(worker);
      if (!job) return;
      pending.delete(worker);
      clearTimeout(job.timer);
      idle.push(worker);
      if (!value) job.reject(Error('Invalid action'));
      else job.resolve(value);
    });
    return worker;
  }
  return {
    get status() {
      return { capacity, workers: workers.size, active: pending.size, failures };
    },
    run(game, seat, data) {
      return new Promise((resolve, reject) => {
        const worker = idle.pop() ?? (workers.size < capacity ? spawn() : undefined);
        if (!worker) return reject(Error('Busy'));
        pending.set(worker, { resolve, reject, timer: setTimeout(() => discard(worker), limit) });
        worker.postMessage({ game, seat, data });
      });
    },
    close() {
      for (const worker of workers) discard(worker);
    },
  };
}
