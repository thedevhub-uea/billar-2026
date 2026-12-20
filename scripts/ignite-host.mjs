import { createServer } from 'node:http';
import { Buffer } from 'node:buffer';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';
import { WebSocketServer } from 'ws';
import sirv from 'sirv';
import { Authority } from '../.ignite/sdk/authority.js';
import { Profiler } from '../.ignite/sdk/performance.js';

export async function host({
  port = 0,
  room,
  hz = 30,
  replicate = hz,
  serve = false,
  directory = '.ignite/labs',
} = {}) {
  const profile = new Profiler(4096, { 'server.tick': 1000 / hz });
  const authority = new Authority({ room, hz, replicate, profile });
  const stats = {
    rx: 0,
    tx: 0,
    rxMessages: 0,
    txMessages: 0,
    closed: 0,
    maxQueue: 0,
    droppedTicks: 0,
  };
  const assets = serve ? sirv(directory) : undefined;
  const server = createServer({ requestTimeout: 5000, headersTimeout: 5000 }, (req, res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; style-src 'self'; connect-src 'self' ws://${address}; worker-src 'self'; object-src 'none'; frame-ancestors 'none'`,
    );
    if (req.headers.host !== address || !assets) {
      res.writeHead(404).end();
      return;
    }
    assets(req, res);
  });
  server.maxConnections = 300;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
  const host = '127.0.0.1';
  server.listen(port, host);
  await once(server, 'listening');
  const address = host + ':' + server.address().port;
  let upgrades = 0,
    epoch = performance.now();
  server.on('upgrade', (req, socket, head) => {
    if (performance.now() - epoch > 1000) {
      epoch = performance.now();
      upgrades = 0;
    }
    if (
      req.headers.host !== address ||
      req.headers.origin !== 'http://' + address ||
      req.url !== '/sync' ||
      wss.clients.size >= 256 ||
      ++upgrades > 300
    ) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      let tokens = 90,
        last = performance.now(),
        joined = false,
        invalid = 0;
      const link = {
        send(data) {
          stats.tx += Buffer.byteLength(data);
          stats.txMessages++;
          ws.send(data);
        },
        close() {
          ws.terminate();
        },
        get buffered() {
          stats.maxQueue = Math.max(stats.maxQueue, ws.bufferedAmount);
          return ws.bufferedAmount;
        },
      };
      const heartbeat = setInterval(() => {
        if (performance.now() - last > (joined ? 10000 : 3000)) link.close();
      }, 1000);
      ws.on('error', () => link.close());
      ws.on('close', () => {
        stats.closed++;
        clearInterval(heartbeat);
        authority.disconnect(link);
      });
      ws.on('message', (data, binary) => {
        const now = performance.now();
        tokens = Math.min(90, tokens + (now - last) * 0.075) - 1;
        last = now;
        if (tokens < 0 || binary) {
          link.close();
          return;
        }
        stats.rx += data.length;
        stats.rxMessages++;
        if (authority.receive(link, data.toString())) joined = true;
        else if (++invalid >= 6 || !joined) ws.close(1008, 'Protocol');
      });
    });
  });
  const interval = 1000 / hz;
  let next = performance.now() + interval,
    timer;
  function run() {
    let steps = 0;
    while (performance.now() >= next && steps++ < 3) {
      profile.measure('server.tick', () => authority.step());
      next += interval;
    }
    if (performance.now() >= next) {
      stats.droppedTicks += Math.ceil((performance.now() - next) / interval);
      next = performance.now() + interval;
    }
    timer = setTimeout(run, Math.max(1, next - performance.now()));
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
