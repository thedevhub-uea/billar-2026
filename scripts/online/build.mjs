import { build } from 'vite';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  copyFileSync,
  cpSync,
  realpathSync,
  readFileSync,
  existsSync,
  mkdirSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { audit, inventory, root } from './verify.mjs';

const web = join(root, 'web'),
  service = join(root, 'service');
process.env.IGNITE_GAME_ONLY = '1';
process.env.PUBLIC_BASE_PATH = './';
await build({ build: { outDir: web, emptyOutDir: true } });
await build({
  configFile: false,
  publicDir: false,
  resolve: {
    alias: [{ find: /^three$/, replacement: join(process.cwd(), 'scripts/online/math.mjs') }],
  },
  define: { 'import.meta.IGNITE_SERVICE_ONLY': 'true' },
  ssr: { noExternal: true, external: ['ws'] },
  build: {
    ssr: true,
    outDir: service,
    emptyOutDir: true,
    rollupOptions: {
      input: { main: 'scripts/online/start.mjs', worker: 'scripts/duel-worker.mjs' },
      output: { entryFileNames: '[name].mjs', chunkFileNames: 'chunks/[name]-[hash].mjs' },
    },
  },
});
const require = createRequire(import.meta.url);
const ws = realpathSync(dirname(require.resolve('ws/package.json')));
cpSync(ws, join(service, 'node_modules/ws'), {
  recursive: true,
  filter: (f) =>
    !f.includes('node_modules/ws/node_modules') && !f.includes('node_modules\\ws\\node_modules'),
});
for (const script of ['001.sql', '002.sql'])
  copyFileSync(join('scripts/online', script), join(service, script));
const licenses = join(service, 'licenses');
mkdirSync(licenses);
const notices = [];
const pwa = createRequire(require.resolve('vite-plugin-pwa'));
for (const name of ['zod', 'three', 'workbox-window', 'vite-plugin-pwa', 'vite']) {
  const base = name === 'workbox-window' ? pwa : require;
  let dir = dirname(base.resolve(name));
  while (
    !existsSync(join(dir, 'LICENSE')) &&
    !existsSync(join(dir, 'license')) &&
    !existsSync(join(dir, 'LICENSE.md'))
  ) {
    if (dir === dirname(dir) || !dir.includes('node_modules'))
      throw Error('Missing license for ' + name);
    dir = dirname(dir);
  }
  const file = ['LICENSE', 'license', 'LICENSE.md'].find((f) => existsSync(join(dir, f)));
  if (['three', 'zod'].includes(name)) copyFileSync(join(dir, file), join(licenses, name + '.txt'));
  notices.push(name + '\n' + readFileSync(join(dir, file), 'utf8'));
}
writeFileSync(join(web, 'THIRD-PARTY-NOTICES.txt'), notices.join('\n\n'));
copyFileSync('scripts/online/service.env.example', join(root, 'service.env.example'));
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const sdk = JSON.parse(readFileSync('.ignite/sdk/package.json', 'utf8')).version;
writeFileSync(
  join(root, 'release.json'),
  JSON.stringify(
    {
      sha,
      app: JSON.parse(readFileSync('package.json', 'utf8')).version,
      sdk,
      schema: 2,
      protocol: 2,
      runtime: process.version,
      files: inventory(),
    },
    null,
    2,
  ) + '\n',
);
audit();
