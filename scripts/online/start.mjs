import process from 'node:process';
import { resolve } from 'node:path';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { host } from '../ignite-host.mjs';
import { openStore } from './store.mjs';
import { settings, listener } from './config.mjs';
import { runtime, validate, schema, protocol } from './runtime.mjs';
import { rotate, age, restore, folder } from './backup.mjs';
import { openSite } from './site.mjs';
import { clientAddress } from './address.mjs';
import { Fault } from './fault.mjs';

const hour = 3600000;
// Sandboxed WebKit pages cannot fetch, so the status is also available once per socket.
const question = '{"v":1,"type":"status"}';
const print = (entry) => console.info(JSON.stringify(entry));

/** Administrative commands work on stopped storage and never open a port. */
async function administer(cmd, policy) {
  if (cmd === 'restore') restore(policy, process.argv[3], validate);
  const store = openStore(policy, validate, Date.now, cmd === 'migrate');
  try {
    const rooms = store.restore().length;
    if (cmd === 'backup') await store.backup(resolve(process.argv[3]));
    print({ ok: true, schema, rooms });
  } finally {
    store.close();
  }
}
async function run() {
  process.umask(0o077);
  const cmd = process.argv[2] ?? 'start';
  const local = !import.meta.IGNITE_SERVICE_ONLY && cmd === 'local';
  const admin = ['migrate', 'verify', 'backup', 'restore'].includes(cmd);
  if (!admin && !local && !['start', 'serve'].includes(cmd)) throw Error('Command');
  // serve publishes the site and the online service from one process, inside a platform container.
  const platform = process.env.DATA_DIR && cmd !== 'start' && !local ? listener(process.env) : null;
  if (cmd === 'serve' && !platform) throw new Fault('DATA_DIR must be an absolute path');
  const site = cmd === 'serve' ? openSite(new URL('../', import.meta.url)) : undefined;
  let policy, reason;
  try {
    policy = settings(process.env, local, platform);
  } catch (e) {
    if (!site) throw e;
    // CPU and local games do not depend on the online settings. Publish them and say what is missing.
    reason =
      e instanceof Fault
        ? e.message
        : 'Check IGNITE_ORIGIN, IGNITE_STORAGE_KEY and the optional limits';
  }
  if (admin) return administer(cmd, policy);
  if (policy?.local) {
    mkdirSync(policy.data, { recursive: true });
    const key = resolve(policy.data, 'development.key');
    if (!existsSync(key))
      writeFileSync(key, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
    policy.storageKey = readFileSync(key, 'utf8');
  }
  const worker = local
    ? new URL('../duel-worker.mjs', import.meta.url)
    : new URL('./worker.mjs', import.meta.url);
  const online = policy && (await runtime(policy, worker, print));
  if (reason) print({ event: 'online-disabled', reason });
  let service;
  try {
    const files = local ? (await import('sirv')).default('.ignite/multiplayer') : undefined;
    const healthy = () => !!online?.healthy();
    const status = () => ({
      version: protocol,
      schema,
      sdk: '0.1.0-alpha.4',
      release: site?.sha,
      delta: true,
      account: !!policy?.key,
      guests: !!policy?.guests,
      ready: healthy() && !online.status.draining,
      maintenance: !healthy(),
      draining: !!online?.status.draining,
      mode: policy?.mode ?? 'production',
      uptime: Math.round(process.uptime()),
      rooms: online?.status.rooms ?? 0,
      players: online?.status.players ?? 0,
    });
    const crowded = (req) => {
      const address = clientAddress(req);
      return online.clients.filter((c) => c.address === address).length >= policy.perAddress;
    };
    const endpoint = {
      path: '/online/sync',
      allow: (req) =>
        !!online &&
        (local ||
          (req.headers['x-forwarded-proto'] === 'https' &&
            policy.hosts.includes(req.headers.host) &&
            !crowded(req))),
      connect: (link, req) =>
        online.connect(link, req.headers['x-game-identity'], clientAddress(req)),
      http(req, res) {
        if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
        if (files && req.url === '/status') req.url = '/online/status';
        if (!req.url.startsWith('/online/')) {
          if (files) return files(req, res);
          if (site) return site.http(req, res);
        }
        const probe = req.url === '/online/healthz' || req.url === '/online/readyz';
        // Probes are for the machine that runs the service. A proxied request is not local.
        if (req.url !== '/online/status' && (!probe || req.headers['x-forwarded-for']))
          return res.writeHead(404).end();
        const info = status();
        res.writeHead(req.url === '/online/readyz' && !info.ready ? 503 : 200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify(req.url === '/online/healthz' ? { alive: true } : info));
      },
    };
    const sessions = {
      get status() {
        return online?.status;
      },
      receive(link, text) {
        if (text !== question) return !!online?.receive(link, text);
        link.send(JSON.stringify({ v: 1, type: 'service', ...status() }));
        // The host closes a socket whose first message did not authenticate it.
        return false;
      },
      disconnect: (link) => online?.disconnect(link),
      step: () => online?.step(),
      dispose: () => online?.dispose(),
    };
    service = await host({
      policy: {
        bind: '0.0.0.0',
        embedded: true,
        allow: () => true,
        connections: 12,
        csp: "default-src 'self'; object-src 'none'; frame-ancestors 'none'",
        ...policy,
        ...(site && { requests: 256 }),
      },
      port: policy?.port ?? platform.port,
      endpoint,
      sessions,
    });
    const metrics = () => ({
      status: online?.status,
      workers: online?.pool,
      profile: service.profile.report(),
      traffic: service.stats,
      cpu: process.cpuUsage(),
      rss: process.memoryUsage().rss,
      uptime: process.uptime(),
      ...online?.counters,
    });
    // The platform keeps container logs without rotation, so write there sparingly.
    const report = setInterval(() => print(metrics()), site ? 600000 : 10000);
    // An update restarts the process, so the first copy is due sooner than the daily ones.
    let copying = false,
      due = hour,
      next = 0;
    const copy = async (asked = false) => {
      if (copying || !healthy() || (!asked && Date.now() < next)) return;
      copying = true;
      // A full disk must not also fill the log.
      next = Date.now() + 600000;
      try {
        if (asked || age(folder(policy)) >= due) {
          await rotate(online.store, folder(policy));
          print({ event: 'backup' });
        }
      } catch (e) {
        print({ event: 'backup-failed', code: e.code ?? e.message });
      }
      copying = false;
      due = 24 * hour;
    };
    void online?.tend();
    const tend = setInterval(() => {
      void online?.tend();
      if (site) void copy();
    }, 1000);
    let stopping = false;
    const stop = async () => {
      if (stopping) return;
      stopping = true;
      online?.drain();
      clearInterval(report);
      clearInterval(tend);
      print(metrics());
      await service.close();
      online?.dispose();
      if (process.connected) process.disconnect();
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    if (process.platform !== 'win32')
      process.on('SIGUSR2', () => {
        online?.drain();
        if (site) void copy(true);
      });
    process.on('message', (m) => {
      if (m === 'sample') process.send?.(metrics());
      if (m === 'drain') online?.drain();
      if (m === 'stop') void stop();
    });
    print(status());
    process.send?.('ready');
  } catch (e) {
    online?.dispose();
    throw e;
  }
}
run().catch((e) => {
  const reason = e.code === 'EADDRINUSE' ? 'Port in use' : e instanceof Fault ? e.message : '';
  console.error(
    'Online service unavailable. ' +
      (reason || 'Check runtime, settings, storage, worker and port') +
      '.',
  );
  process.exitCode = 1;
});
