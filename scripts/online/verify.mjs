import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';
import assert from 'node:assert/strict';

export const root = resolve('.ignite/release');
function* entries(base, prefix = '') {
  for (const name of readdirSync(base).sort()) {
    const path = join(base, name);
    const stat = lstatSync(path);
    assert.ok(!stat.isSymbolicLink() && !name.includes('\\'), 'Unsafe release path');
    const file = prefix + name;
    if (stat.isDirectory()) yield* entries(path, file + '/');
    else {
      assert.ok(stat.isFile(), 'Unexpected release entry');
      yield file;
    }
  }
}
export function inventory(base = root) {
  const files = {};
  assert.ok(lstatSync(base).isDirectory(), 'Invalid release root');
  for (const file of entries(base)) {
    if (file === 'release.json') continue;
    const client = file.startsWith('web/');
    if (!client && !['service.env.txt', 'package.json'].includes(file))
      assert.ok(
        /^service\/(?:(?:main|worker)\.mjs|00[1-3]\.sql|chunks\/[\w-]+\.mjs|licenses\/(?:three|zod)\.txt|node_modules\/ws\/(?:LICENSE|README\.md|package\.json|wrapper\.mjs|(?:index|browser)\.js|lib\/[\w-]+\.js))$/.test(
          file,
        ),
        'Unexpected file outside web release',
      );
    const data = readFileSync(join(base, file));
    if (file === 'service.env.txt')
      assert.ok(
        !/^[ \t]*IGNITE_STORAGE_KEY[ \t]*=[ \t]*\S+/m.test(data.toString()),
        'Non-empty secret in example',
      );
    if (client) {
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
  const files = inventory();
  const release = JSON.parse(readFileSync(join(root, 'release.json'), 'utf8'));
  assert.match(release.sha, /^[a-f0-9]{40}$/);
  assert.equal(release.protocol, 2);
  assert.equal(release.schema, 3);
  assert.equal(release.sdk, '0.1.0-alpha.4');
  assert.deepEqual(files, release.files);
  for (const f of [
    'web/index.html',
    'web/THIRD-PARTY-NOTICES.txt',
    'web/sw.js',
    'service/main.mjs',
    'service/worker.mjs',
    'service/001.sql',
    'service/002.sql',
    'service/003.sql',
    'service.env.txt',
    'package.json',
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
  // Equal contents print equal digests, whatever the commit or the machine that built them.
  const digest = createHash('sha256')
    .update(JSON.stringify(Object.entries(files).sort()))
    .digest('hex');
  const count = Object.keys(files).length;
  console.info('Release verified', release.sha, count, 'files', digest.slice(0, 16));
}
if (pathToFileURL(process.argv[1]).href === import.meta.url) audit();
