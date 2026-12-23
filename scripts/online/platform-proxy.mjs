import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { once } from 'node:events';

/**
 * Reproduces what The Dev Hub adds to a project page: its prefix, forwarded headers and sandbox policy,
 * with the same directives its gateway sends in production.
 * It is a test double. The rehearsal runs the platform's own nginx and Django instead.
 */
export const policy = (base) => {
  const socket = base.replace('http', 'ws');
  return [
    'sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-pointer-lock allow-downloads',
    "default-src 'none'",
    `script-src ${base}`,
    `style-src ${base} 'unsafe-inline'`,
    `img-src ${base} data: blob:`,
    `font-src ${base} data:`,
    `media-src ${base} data: blob:`,
    `connect-src ${base} ${socket} data: blob: ${new URL('/gaming/api/v1/', base)}`,
    `worker-src ${base} blob: data:`,
    `manifest-src ${base}`,
    `form-action ${base}`,
    `base-uri ${base}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
  ].join('; ');
};
const hidden = new Set(['content-security-policy', 'access-control-allow-origin', 'connection']);

export async function platformProxy({ upstream, host, prefix, port = 0, sandbox = true, gaming }) {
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
  const address = () => 'http://127.0.0.1:' + server.address().port + prefix;
  const server = createServer((req, res) => {
    if (gaming && req.url.startsWith('/gaming/api/v1/')) return void gaming.handle(req, res);
    if (gaming && req.url === prefix + '.well-known/gaming.json')
      return res
        .writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' })
        .end(
          JSON.stringify({
            game: 'pocket-chaos',
            api: new URL('/gaming/api/v1/', address()).href,
          }),
        );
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
          ...(sandbox && { 'Content-Security-Policy': policy(address()) }),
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
    url: address(),
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
