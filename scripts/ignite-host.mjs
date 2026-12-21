import { createServer } from 'node:http';
import { createServer as createTLS } from 'node:https';
import { Buffer } from 'node:buffer';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';
import { WebSocketServer } from 'ws';
import { Authority } from '../.ignite/sdk/authority.js';
import { Profiler } from '../.ignite/sdk/performance.js';

export async function host({
  port = 0,
  policy,
  sessions,
  endpoint,
  room,
  hz = 30,
  replicate = hz,
  serve = false,
  directory = '.ignite/labs',
} = {}) {
  const profile = new Profiler(4096, { 'server.tick': 1000 / hz });
  const authority = sessions ?? new Authority({ room, hz, replicate, profile });
  const stats = {
    rx: 0,
    tx: 0,
    rxMessages: 0,
    txMessages: 0,
    closed: 0,
    maxQueue: 0,
    droppedTicks: 0,
  };
  const assets =
    serve && !import.meta.IGNITE_SERVICE_ONLY
      ? (await import('sirv')).default(directory)
      : undefined;
  const listener = (req, res) => {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      policy
        ? policy.csp
        : `default-src 'self'; style-src 'self'; connect-src 'self' ws://${address}; worker-src 'self'; object-src 'none'; frame-ancestors 'none'`,
    );
    if (
      req.headers.host !== address ||
      (!endpoint && !assets) ||
      (policy && !policy.allow(req.socket.remoteAddress))
    ) {
      res.writeHead(404).end();
      return;
    }
    if (endpoint) return endpoint.http(req, res);
    if (policy) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
      if (req.url === '/status') {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json');
        return res.end(
          JSON.stringify({
            version: 1,
            delta: !!sessions?.supportsDelta,
            mode: policy.mode,
            ...authority.status,
            uptime: Math.round((performance.now() - started) / 1000),
          }),
        );
      }
      if (
        !/^\/(?:index\.html|assets\/[\w.-]+\.(?:js|css|webp|ogg|mp3|woff2)|icons\/[\w.-]+|break\.webp|manifest\.webmanifest|sw\.js|workbox-[\w-]+\.js|registerSW\.js)?$/.test(
          req.url,
        )
      )
        return res.writeHead(404).end();
    }
    assets(req, res);
  };
  const started = performance.now(),
    timeouts = { requestTimeout: 5000, headersTimeout: 5000 };
  const server = policy?.tls
    ? createTLS({ ...timeouts, ...policy.tls, minVersion: 'TLSv1.2' }, listener)
    : createServer(timeouts, listener);
  server.setTimeout(15000);
  server.maxConnections = policy ? policy.connections + 24 : 300;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
  const host = policy?.bind ?? '127.0.0.1';
  server.listen(port, host, policy ? Math.min(128, policy.connections + 24) : 300);
  await once(server, 'listening');
  const address = policy?.address ?? host + ':' + server.address().port;
  let upgrades = 0,
    epoch = performance.now();
  server.on('upgrade', (req, socket, head) => {
    if (performance.now() - epoch > 1000) {
      epoch = performance.now();
      upgrades = 0;
    }
    if (
      req.headers.host !== address ||
      (policy && !policy.allow(socket.remoteAddress)) ||
      req.headers.origin !== (policy?.origin ?? 'http://' + address) ||
      (endpoint && !endpoint.allow(req)) ||
      req.url !== (endpoint?.path ?? '/sync') ||
      wss.clients.size >= (policy?.connections ?? 256) ||
      ++upgrades > (policy ? 32 : 300)
    ) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      socket.setTimeout(0);
      const burst = policy ? 20 : 90;
      let tokens = burst,
        last = performance.now(),
        joined = false,
        invalid = 0;
      const link = {
        send(data) {
          stats.tx += Buffer.byteLength(data);
          stats.txMessages++;
          if (ws.readyState === 1) ws.send(data);
        },
        close() {
          ws.terminate();
        },
        get buffered() {
          stats.maxQueue = Math.max(stats.maxQueue, ws.bufferedAmount);
          return ws.bufferedAmount;
        },
      };
      endpoint?.connect(link, req);
      const heartbeat = setInterval(() => {
        if (performance.now() - last > (joined ? 10000 : 3000)) link.close();
      }, 1000);
      ws.on('error', () => link.close());
      ws.on('close', () => {
        stats.closed++;
        clearInterval(heartbeat);
        try {
          authority.disconnect(link);
        } catch {
          link.close();
        }
      });
      ws.on('message', (data, binary) => {
        const now = performance.now();
        tokens = Math.min(burst, tokens + (now - last) * (policy ? 0.008 : 0.075)) - 1;
        last = now;
        if (tokens < 0 || binary) {
          link.close();
          return;
        }
        stats.rx += data.length;
        stats.rxMessages++;
        try {
          if (authority.receive(link, data.toString())) joined = true;
          else if (++invalid >= 6 || !joined) ws.close(1008, 'Protocol');
        } catch {
          link.close();
        }
      });
    });
  });
  const interval = 1000 / hz;
  let lastTick = performance.now();
  let next = lastTick + interval,
    timer;
  function run() {
    let steps = 0;
    while (performance.now() >= next && steps++ < 3) {
      const now = performance.now();
      profile.record('server.interval', now - lastTick);
      profile.record('server.lag', now - next);
      lastTick = now;
      profile.measure('server.tick', () => authority.step());
      next += interval;
    }
    const now = performance.now();
    if (now >= next) {
      const dropped = Math.floor((now - next) / interval) + 1;
      stats.droppedTicks += dropped;
      next += dropped * interval;
    }
    timer = setTimeout(run, Math.max(1, Math.ceil(next - now)));
  }
  run();
  return {
    address,
    authority,
    stats,
    profile,
    close: async () => {
      clearTimeout(timer);
      authority.dispose();
      for (const ws of wss.clients) ws.terminate();
      wss.close();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
