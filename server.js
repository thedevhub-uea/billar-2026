import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';

function hasVite() {
  try {
    import.meta.resolve('vite');
    return true;
  } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND') return false;
    throw error;
  }
}

if (process.env.NODE_ENV === 'production' || process.env.PORT || !hasVite()) {
  const dist = new URL('./dist/', import.meta.url);
  if (!existsSync(new URL('index.html', dist))) {
    console.error('Missing dist/index.html. Run pnpm build before starting the production server.');
    process.exitCode = 1;
  } else {
    const base = process.env.PUBLIC_BASE_PATH ?? '/';
    const serve = sirv(fileURLToPath(dist), { etag: true });
    const server = createServer((request, response) => {
      if (request.method === 'GET' || request.method === 'HEAD') {
        // The reverse proxy may forward the public path or strip its prefix.
        if (base !== '/' && request.url.startsWith(base)) {
          request.url = request.url.slice(base.length - 1);
        }
        serve(request, response);
        return;
      }

      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    });
    server.listen(Number(process.env.PORT ?? 5173), '0.0.0.0', () => {
      console.info(`Serving the production build on port ${server.address().port}`);
    });
  }
} else {
  const { createServer: createViteServer } = await import('vite');
  const server = await createViteServer({ root: fileURLToPath(new URL('.', import.meta.url)) });
  await server.listen();
  server.printUrls();
}
