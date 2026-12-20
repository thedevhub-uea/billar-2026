import { createServer } from 'node:http';
import sirv from 'sirv';
// The parent directory may contain private room checkpoints. Serve only
// the built browser fixtures, even for requests from the same computer.
const fixtures = sirv('.ignite', { dev: true });
createServer((req, res) => {
  const path = req.url?.split('?')[0] ?? '';
  if (
    req.headers.host !== '127.0.0.1:4189' ||
    !['GET', 'HEAD'].includes(req.method) ||
    !/^\/(?:game|labs|templates\/[a-z]+\/dist)\/[\w./-]+$/.test(path) ||
    path.split('/').some((part) => part.startsWith('.'))
  ) {
    res.writeHead(404).end();
    return;
  }
  fixtures(req, res);
}).listen(4189, '127.0.0.1');
