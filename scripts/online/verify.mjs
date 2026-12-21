import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';
import assert from 'node:assert/strict';

export const root = resolve('.ignite/release');
export function inventory() {
  const files = {};
  for (const entry of readdirSync(root, { recursive: true }).sort()) {
    const file = entry.replaceAll('\\', '/');
    const path = join(root, file),
      stat = lstatSync(path);
    if (stat.isDirectory() || file === 'release.json') continue;
    assert.ok(stat.isFile() && !stat.isSymbolicLink());
    const data = readFileSync(path);
    if (file.startsWith('web/')) {
      assert.match(
        file,
        /^web\/(?:index\.html|assets\/[\w.-]+\.(?:js|css|woff2|webp|ogg|mp3|wasm|glb|ktx2)|icons\/[\w.-]+\.(?:png|svg)|THREE-LICENSE\.txt|THIRD-PARTY-NOTICES\.txt|break\.webp|manifest\.webmanifest|sw\.js|workbox-[\w-]+\.js)$/,
      );
      if (/\.(?:js|css|html|webmanifest)$/.test(file))
        assert.ok(
          !/(?:localhost|127\.0\.0\.1|192\.168\.\d+\.|(?<![.\w])10\.\d+\.\d+\.\d+(?![.\d])|\b172\.(?:1[6-9]|2\d|3[01])\.\d+\.|ws:\/\/|BEGIN [\w ]*PRIVATE KEY|node:sqlite|matches\.sqlite|IGNITE_STORAGE_KEY|IGNITE_ACCESS_KEY)/i.test(
            data.toString(),
          ),
          'Internal reference in ' + file,
        );
    }
    files[file] = createHash('sha256').update(data).digest('hex');
  }
  return files;
}
export function audit() {
  const release = JSON.parse(readFileSync(join(root, 'release.json'), 'utf8'));
  assert.equal(release.protocol, 2);
  assert.equal(release.schema, 2);
  assert.equal(release.sdk, '0.1.0-alpha.4');
  assert.deepEqual(inventory(), release.files);
  for (const f of [
    'web/index.html',
    'web/THIRD-PARTY-NOTICES.txt',
    'web/sw.js',
    'service/main.mjs',
    'service/worker.mjs',
    'service/001.sql',
    'service/002.sql',
    'service.env.example',
  ])
    assert.ok(release.files[f], f);
  for (const name of Object.keys(release.files).filter(
    (f) => f.startsWith('service/') && !f.includes('node_modules') && f.endsWith('.mjs'),
  )) {
    const code = readFileSync(join(root, name), 'utf8');
    assert.ok(
      !/WebGLRenderer|new AudioContext|document\.createElement\(['"]canvas['"]\)/.test(code),
      'Renderer in ' + name,
    );
  }
  const manifest = JSON.parse(readFileSync(join(root, 'web/manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  console.info('Release verified', release.sha, Object.keys(release.files).length, 'files');
}
if (pathToFileURL(process.argv[1]).href === import.meta.url) audit();
