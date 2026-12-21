import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { once } from 'node:events';

/**
 * Reproduces what The Dev Hub adds to a project page: its prefix, forwarded headers and sandbox policy.
 * It is a test double. The rehearsal runs the platform's own nginx and Django instead.
 */
export const policy =
  'sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox; ' +
  "default-src 'self' 'unsafe-inline' data:; img-src 'self' data: https:; frame-ancestors 'none'; base-uri 'self'; object-src 'none'";
const hidden = new Set(['content-security-policy', 'access-control-allow-origin', 'connection']);

export async function platformProxy({ upstream, host, prefix, port = 0 }) {
  const forwarded = (req) => ({
    host,
    'x-forwarded-for': '198.51.100.7, ' + (req.headers['x-test-address'] ?? '203.0.113.5'),
    'x-forwarded-proto': 'https',
    'x-forwarded-prefix': prefix.slice(0, -1),
  });
  const pass = (headers) => {
    const kept = { ...headers };
    for (const name of ['host', 'connection', 'cookie']) delete kept[name];
    return kept;
  };
  const server = createServer((req, res) => {
    if (!req.url.startsWith(prefix)) return res.writeHead(404).end();
    const bridge = request(
      {
        host: '127.0.0.1',
        port: upstream,
        method: req.method,
        path: req.url.slice(prefix.length - 1),
        headers: { ...pass(req.headers), ...forwarded(req) },
      },
      (reply) => {
        const headers = Object.entries(reply.headers).filter(([name]) => !hidden.has(name));
        res.writeHead(reply.statusCode, {
          ...Object.fromEntries(headers),
          'Content-Security-Policy': policy,
          'Cross-Origin-Resource-Policy': 'cross-origin',
          'Access-Control-Allow-Origin': '*',
        });
        reply.pipe(res);
      },
    );
    bridge.on('error', () => res.writeHead(502).end());
    req.pipe(bridge);
  });
  server.on('upgrade', (req, socket, head) => {
    if (!req.url.startsWith(prefix)) return socket.destroy();
    const link = connect(upstream, '127.0.0.1', () => {
      const headers = {
        ...pass(req.headers),
        ...forwarded(req),
        connection: 'Upgrade',
        upgrade: 'websocket',
      };
      link.write(
        `GET ${req.url.slice(prefix.length - 1)} HTTP/1.1\r\n` +
          Object.entries(headers)
            .map(([k, v]) => k + ': ' + v)
            .join('\r\n') +
          '\r\n\r\n',
      );
      link.write(head);
      socket.pipe(link).pipe(socket);
    });
    link.on('error', () => socket.destroy());
    socket.on('error', () => link.destroy());
    link.on('close', () => socket.destroy());
    socket.on('close', () => link.destroy());
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return {
    url: 'http://127.0.0.1:' + server.address().port + prefix,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
