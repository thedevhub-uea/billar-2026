import { adapter } from '../duel-domain.mjs';
import { turnPool } from '../ignite-turn-pool.mjs';
import { openStore, schema } from './store.mjs';
import { Hub, protocol, stored } from './hub.mjs';
import { beforeMigration } from './backup.mjs';

export const validate = (row) => stored.parse(row);
export { schema, protocol };

/**
 * One running online service: storage, solver workers and rooms. A failure never leaves it half open.
 * tend() replaces a faulted instance, so a transient disk or worker error does not need an operator.
 */
export async function runtime(policy, worker, log = () => {}, clock = Date.now) {
  let current,
    busy = false,
    retry = 0,
    delay = 5000,
    draining = false;
  /** Every worker solves real shots before it serves one. A cold solver is many times slower. */
  async function probe(pool) {
    const all = (run) => Promise.all(Array.from({ length: pool.status.capacity }, run));
    const rack = adapter(pool).start({ style: 'classic', variant: 'eight' }, 'probe');
    const [{ game }] = await all(() => pool.run(rack, 0, { place: { x: -0.7, z: 0 } }));
    const shot = { angle: 0, power: 0.85, spin: { x: 0, y: 0 } };
    for (let i = 0; i < 3; i++) await all(() => pool.run(game, 0, { shot }));
  }
  async function open() {
    if (policy.embedded) await beforeMigration(policy, schema);
    const store = openStore(policy, validate, clock, policy.local || policy.embedded);
    // A shared small processor may need seconds for the first shots after a start.
    const pool = turnPool(worker, 2, 20000);
    try {
      await probe(pool);
      const hub = new Hub(policy, store, pool, clock);
      hub.draining = draining;
      return { store, pool, hub };
    } catch (e) {
      pool.close();
      store.close();
      throw e;
    }
  }
  function shut() {
    if (!current) return;
    const { store, pool, hub } = current;
    current = undefined;
    const links = [...hub.clients.keys()];
    hub.dispose();
    for (const raw of links) raw.close();
    pool.close();
    store.close();
  }
  function failed(e) {
    retry = clock() + delay;
    delay = Math.min(60000, delay * 2);
    log({ event: 'online-unavailable', code: e.code ?? e.message });
  }
  // The embedding process also publishes the offline game. It opens at once and tend() does the rest.
  if (!policy.embedded) current = await open();
  const healthy = () =>
    !!current &&
    !current.hub.status.maintenance &&
    current.pool.status.workers === current.pool.status.capacity;
  return {
    healthy,
    get store() {
      return current?.store;
    },
    get pool() {
      return current?.pool.status;
    },
    get counters() {
      return current?.hub.counters;
    },
    get status() {
      return (
        current?.hub.status ?? {
          rooms: 0,
          players: 0,
          online: 0,
          queued: 0,
          maintenance: true,
          draining,
        }
      );
    },
    get clients() {
      return current ? [...current.hub.clients.values()] : [];
    },
    connect: (...args) => current?.hub.connect(...args),
    receive: (link, text) => current?.hub.receive(link, text) ?? false,
    disconnect: (link) => current?.hub.disconnect(link),
    step: () => current?.hub.step(),
    drain() {
      draining = true;
      if (current) current.hub.draining = true;
    },
    async tend() {
      if (busy || healthy()) return;
      busy = true;
      try {
        // A crashed worker leaves the rooms intact. Only the pool needs warming up again.
        if (current && !current.hub.status.maintenance) {
          if (current.pool.status.active === 0) await probe(current.pool);
          return;
        }
        if (clock() < retry) return;
        shut();
        current = await open();
        delay = 5000;
        log({ event: 'online-ready' });
      } catch (e) {
        failed(e);
      } finally {
        busy = false;
      }
    },
    dispose: shut,
  };
}
