import process from 'node:process';
import { resolve } from 'node:path';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { host } from '../ignite-host.mjs';
import { adapter } from '../duel-domain.mjs';
import { turnPool } from '../ignite-turn-pool.mjs';
import { openStore } from './store.mjs';
import { settings } from './config.mjs';
import { Hub, protocol, stored } from './hub.mjs';

async function run() {
  process.umask(0o077);
  const cmd = process.argv[2] ?? 'start';
  const policy = settings(process.env, !import.meta.IGNITE_SERVICE_ONLY && cmd === 'local');
  if (policy.local) {
    mkdirSync(policy.data, { recursive: true });
    const key = resolve(policy.data, 'development.key');
    if (!existsSync(key))
      writeFileSync(key, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
    policy.storageKey = readFileSync(key, 'utf8');
  }
  const store = openStore(
    policy,
    (row) => stored.parse(row),
    Date.now,
    policy.local || cmd === 'migrate',
  );
  if (['migrate', 'verify', 'backup'].includes(cmd)) {
    try {
      const rooms = store.restore().length;
      if (cmd === 'backup') await store.backup(resolve(process.argv[3]));
      console.info(JSON.stringify({ ok: true, schema: 2, rooms }));
    } finally {
      store.close();
    }
    return;
  }
  if (!['local', 'start'].includes(cmd)) throw Error('Command');
  const worker = policy.local
    ? new URL('../duel-worker.mjs', import.meta.url)
    : new URL('./worker.mjs', import.meta.url);
  const pool = turnPool(worker, 2);
  let service,
    probe = false,
    retrying = false;
  async function checkWorkers() {
    retrying = true;
    try {
      const game = adapter(pool).start({ style: 'classic', variant: 'eight' }, 'probe');
      await Promise.all([0, 1].map(() => pool.run(game, 0, { place: { x: -0.7, z: 0 } })));
      probe = true;
    } finally {
      retrying = false;
    }
  }
  try {
    await checkWorkers();
    const hub = new Hub(policy, store, pool);
    const files =
      !import.meta.IGNITE_SERVICE_ONLY && policy.local
        ? (await import('sirv')).default('.ignite/multiplayer')
        : undefined;
    const healthy = () => !hub.status.maintenance && probe && pool.status.workers === 2;
    const status = () => ({
      version: protocol,
      schema: 2,
      sdk: '0.1.0-alpha.4',
      delta: true,
      account: !!policy.key,
      guests: policy.guests,
      ready: healthy() && !hub.draining,
      maintenance: !healthy(),
      draining: hub.draining,
      mode: policy.mode,
      uptime: Math.round(process.uptime()),
      rooms: hub.status.rooms,
      players: hub.status.players,
    });
    const endpoint = {
      path: '/online/sync',
      allow: (req) => healthy() && (policy.local || req.headers['x-forwarded-proto'] === 'https'),
      connect: (link, req) => hub.connect(link, req.headers['x-game-identity']),
      http(req, res) {
        if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
        if (files && req.url === '/status') req.url = '/online/status';
        if (files && !req.url.startsWith('/online/')) return files(req, res);
        const info = status();
        if (!['/online/healthz', '/online/readyz', '/online/status'].includes(req.url))
          return res.writeHead(404).end();
        res.writeHead(req.url === '/online/readyz' && !info.ready ? 503 : 200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify(req.url === '/online/healthz' ? { alive: true } : info));
      },
    };
    service = await host({ policy, port: policy.port, endpoint, sessions: hub });
    const metrics = () => ({
      status: hub.status,
      workers: pool.status,
      profile: service.profile.report(),
      traffic: service.stats,
      cpu: process.cpuUsage(),
      rss: process.memoryUsage().rss,
      uptime: process.uptime(),
      ...hub.counters,
    });
    const timer = setInterval(() => {
      console.info(JSON.stringify(metrics()));
      if (!retrying && pool.status.workers < 2 && pool.status.active === 0)
        void checkWorkers().catch(() => {
          probe = false;
        });
    }, 10000);
    let stopping = false;
    const stop = async () => {
      if (stopping) return;
      stopping = true;
      hub.draining = true;
      clearInterval(timer);
      console.info(JSON.stringify(metrics()));
      await service.close();
      pool.close();
      store.close();
      if (process.connected) process.disconnect();
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    if (process.platform !== 'win32')
      process.on('SIGUSR2', () => {
        hub.draining = true;
      });
    process.on('message', (m) => {
      if (m === 'sample') process.send?.(metrics());
      if (m === 'drain') hub.draining = true;
      if (m === 'stop') void stop();
    });
    console.info(JSON.stringify(status()));
    process.send?.('ready');
  } catch (e) {
    pool.close();
    store.close();
    throw e;
  }
}
run().catch((e) => {
  console.error(
    'Online service unavailable. Check runtime, settings, storage, worker and port.',
    e.code === 'EADDRINUSE' ? 'Port in use.' : '',
  );
  process.exitCode = 1;
});
