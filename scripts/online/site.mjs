import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { extname } from 'node:path';
import { Fault } from './fault.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function read(root, name) {
  try {
    return readFileSync(new URL(name, root));
  } catch {
    throw new Fault('Release file is missing: ' + name);
  }
}
/** Verify the release once and keep its small web tree in memory. The manifest is the only path list. */
export function openSite(root) {
  const release = JSON.parse(read(root, 'release.json').toString());
  const site = new Map();
  for (const [name, hash] of Object.entries(release.files)) {
    const data = read(root, name);
    if (createHash('sha256').update(data).digest('hex') !== hash)
      throw new Fault('Release file does not match its manifest: ' + name);
    if (!name.startsWith('web/')) continue;
    const type = types[extname(name)];
    if (!type) throw Error('Unknown web type: ' + name);
    const text = !/^image\/(?!svg)/.test(type);
    site.set(name.slice(3), {
      data,
      zip: text ? gzipSync(data) : undefined,
      type,
      etag: '"' + hash.slice(0, 32) + '"',
      // Only names that change with their contents may skip revalidation.
      cache: /^web\/(?:assets\/|workbox-)/.test(name)
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
    });
  }
  site.set('/', site.get('/index.html'));
  return {
    sha: release.sha,
    http(req, res) {
      const file = site.get(req.url.split('?')[0]);
      if (!file) return res.writeHead(404, { 'Cache-Control': 'no-store' }).end();
      const headers = { 'Cache-Control': file.cache, ETag: file.etag, Vary: 'Accept-Encoding' };
      // A proxy may weaken the validator after compressing the response.
      const known = req.headers['if-none-match']
        ?.split(',')
        .map((t) => t.trim().replace(/^W\//, ''));
      if (known?.includes(file.etag)) return res.writeHead(304, headers).end();
      const zip = file.zip && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
      const body = zip ? file.zip : file.data;
      res.writeHead(200, {
        ...headers,
        ...(zip && { 'Content-Encoding': 'gzip' }),
        'Content-Type': file.type,
        'Content-Length': body.length,
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    },
  };
}
