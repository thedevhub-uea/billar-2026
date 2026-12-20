import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { Buffer } from 'node:buffer';
import ts from 'typescript';
import { build } from 'vite';
import { execFileSync } from 'node:child_process';
const text = (path) => readFileSync(path, 'utf8');
const json = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const version = (name) => JSON.parse(text('node_modules/' + name + '/package.json')).version;
const dest = resolve('.ignite/starters'),
  sdk = resolve('.ignite/sdk');
const result = {
  sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  projects: [],
};
const host = text('scripts/ignite-host.mjs')
  .replaceAll('../.ignite/sdk/authority.js', '@ignite/sdk/authority')
  .replaceAll('../.ignite/sdk/performance.js', '@ignite/sdk/performance')
  .replaceAll("'.ignite/labs'", "'dist'");
cpSync(sdk, dest + '/node_modules/@ignite/sdk', { recursive: true });
for (const name of [
  'visual',
  'lighting',
  'first',
  'multiplayer',
  'server',
  'prediction',
  'stream',
  'profile',
  'adaptive',
]) {
  const root = resolve(dest, name),
    physics = name === 'first',
    headless = name === 'server',
    network = ['prediction', 'multiplayer', 'server'].includes(name);
  const dependencies = {
    '@ignite/sdk': 'file:vendor/sdk',
    ...(!network && { three: version('three') }),
    ...(physics && { '@dimforge/rapier3d-compat': version('@dimforge/rapier3d-compat') }),
    ...(headless && { ws: version('ws'), sirv: version('sirv') }),
  };
  mkdirSync(root, { recursive: true });
  cpSync(sdk, root + '/vendor/sdk', { recursive: true });
  json(root + '/package.json', {
    name: 'ignite-' + name,
    type: 'module',
    private: true,
    packageManager: 'pnpm@10.0.0',
    dependencies,
    devDependencies: headless
      ? {}
      : {
          vite: version('vite'),
          typescript: version('typescript'),
          ...(!network && { '@types/three': version('@types/three') }),
        },
    scripts: headless
      ? { start: 'node server.mjs', build: 'node --check server.mjs && node --check host.mjs' }
      : { dev: 'vite --host 127.0.0.1', build: 'tsc --noEmit && vite build --base=./' },
  });
  if (headless) {
    writeFileSync(root + '/host.mjs', host);
    cpSync('examples/ignite/server.mjs', root + '/server.mjs');
    cpSync(dest + '/multiplayer/dist', root + '/dist', { recursive: true });
    // Resolve the public entry in Node without renderer, simulated clients or Rapier.
    const { host: open } = await import('../.ignite/starters/server/host.mjs');
    const instance = await open();
    await instance.close();
    result.projects.push({ name, dependencies });
    continue;
  }
  const config = {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      types: [],
      strict: true,
      skipLibCheck: true,
      noEmit: true,
    },
    include: ['main.ts'],
  };
  json(root + '/tsconfig.json', config);
  cpSync('examples/ignite/' + name + '.ts', root + '/main.ts');
  writeFileSync(
    root + '/index.html',
    '<!doctype html><meta charset="utf-8"><title>IGNITE · ' +
      name +
      '</title><link rel="stylesheet" href="./screen.css"><canvas></canvas><script type="module" src="./main.ts"></script>',
  );
  writeFileSync(
    root + '/screen.css',
    'body{margin:0}canvas{display:block;width:100vw;height:100dvh}',
  );
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, root);
  const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(parsed.fileNames, parsed.options));
  if (diagnostics.length)
    throw Error(
      diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join('\n'),
    );
  const bundle = await build({
    configFile: false,
    root,
    base: './',
    logLevel: 'error',
    build: { target: 'es2022' },
  });
  const chunks = [bundle].flat().flatMap((b) => b.output.filter((o) => o.type === 'chunk'));
  const modules = chunks.flatMap((c) => Object.keys(c.modules));
  if (
    modules.some((m) => /\/src\/(adapters|ignite)\//.test(m)) ||
    modules.some((m) => m.includes('rapier3d-compat')) !== physics ||
    modules.some((m) => m.includes('/@ignite/sdk/network.js')) !== (name === 'multiplayer') ||
    modules.some((m) => m.includes('/@ignite/sdk/protocol.js')) !== network ||
    (network && modules.some((m) => m.includes('/three/')))
  )
    throw Error('Incorrect dependency closure for ' + name);
  const sizes = chunks.map((c) => ({
    file: c.fileName,
    raw: Buffer.byteLength(c.code),
    gzip: gzipSync(c.code).length,
    brotli: brotliCompressSync(c.code).length,
  }));
  result.projects.push({ name, dependencies, sizes });
  console.info(
    name,
    sizes.map((s) => s.gzip),
  );
}
json(dest + '/sizes.json', result);
