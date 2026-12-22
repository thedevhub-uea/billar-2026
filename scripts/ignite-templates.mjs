import { mkdirSync, cpSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { Buffer } from 'node:buffer';
import { build } from 'vite';
import ts from 'typescript';
const text = (path) => readFileSync(path, 'utf8');
const { packageManager } = JSON.parse(text('package.json'));
const installed = (name) => JSON.parse(text('node_modules/' + name + '/package.json')).version;
const dest = '.ignite/templates';
const report = [];
const json = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const scenes = ['physics', 'obby', 'adventure', 'drive', 'city', 'first', 'visual'];
// Install the exact built directory locally. No Vite alias or workspace TS paths.
cpSync('.ignite/sdk', dest + '/node_modules/@ignite/sdk', { recursive: true });
for (const name of scenes) {
  const root = resolve(dest, name);
  const control = name === 'visual';
  const single = name === 'first' || control;
  const dependencies = {
    '@ignite/sdk': 'file:vendor/sdk',
    three: installed('three'),
    ...(!control && { '@dimforge/rapier3d-compat': installed('@dimforge/rapier3d-compat') }),
  };
  mkdirSync(root, { recursive: true });
  cpSync('.ignite/sdk', root + '/vendor/sdk', { recursive: true });
  mkdirSync(root + '/public/licenses', { recursive: true });
  for (const lib of control ? ['three'] : ['three', 'rapier3d-compat'])
    cpSync('.ignite/sdk/' + lib + '-LICENSE.txt', root + '/public/licenses/' + lib + '.txt');
  json(root + '/package.json', {
    packageManager,
    name: 'ignite-' + name,
    type: 'module',
    private: true,
    scripts: { dev: 'vite', build: 'tsc --noEmit && vite build --base=./' },
    dependencies,
    devDependencies: {
      vite: installed('vite'),
      typescript: installed('typescript'),
      '@types/three': installed('@types/three'),
    },
  });
  const config = {
    compilerOptions: {
      strict: true,
      module: 'ESNext',
      moduleResolution: 'Bundler',
      noEmit: true,
      types: ['vite/client'],
      target: 'ES2022',
      skipLibCheck: true,
    },
    include: ['*.ts'],
  };
  json(root + '/tsconfig.json', config);
  const files = single
    ? []
    : [
        'lab.ts',
        'style.css',
        name + '.ts',
        ...(name === 'physics' ? [] : ['actors.ts']),
        ...(name === 'city' ? ['city-profile.ts'] : []),
      ];
  for (const file of [...files, 'ignite.svg']) cpSync('src/labs/' + file, root + '/' + file);
  const html = single
    ? '<html><head><link rel="icon" href="./ignite.svg"></head><body style="margin:0"><canvas style="width:100vw;height:100vh;display:block"></canvas><script type="module" src="./main.ts"></script></body></html>'
    : text('labs.html')
        .replaceAll('./src/labs/', './')
        .replace('<select id="demo" aria-label="Demo"></select>', name);
  writeFileSync(root + '/index.html', html);
  const main = single
    ? text('examples/ignite/' + name + '.ts')
    : [
        "import { makeLab } from './lab';",
        "import { run } from './" + name + "';",
        "import './style.css';",
        "document.querySelectorAll<HTMLElement>('header nav:last-child').forEach(n => n.style.display='none');",
        "const lab = await makeLab('medium',true);",
        'run(lab);',
        'lab.stage.start();',
        "window.addEventListener('pagehide', e => { if (!e.persisted) lab.stage.dispose() });",
      ].join('\n');
  writeFileSync(root + '/main.ts', main);
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, root);
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length)
    throw Error(
      diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join('\n'),
    );
  const start = performance.now();
  const result = await build({
    configFile: false,
    root,
    base: './',
    logLevel: 'error',
    build: { target: 'es2022' },
  });
  const chunks = (Array.isArray(result) ? result : [result]).flatMap((b) =>
    b.output.filter((o) => o.type === 'chunk'),
  );
  const buildMs = Math.round(performance.now() - start);
  const initial = new Set(chunks.filter((c) => c.isEntry).map((c) => c.fileName));
  for (const file of initial) {
    for (const dep of chunks.find((c) => c.fileName === file)?.imports ?? []) initial.add(dep);
  }
  const bundle = chunks.map((c) => ({
    file: c.fileName,
    initial: initial.has(c.fileName),
    raw: Buffer.byteLength(c.code),
    gzip: gzipSync(c.code, { level: 9 }).length,
    brotli: brotliCompressSync(c.code, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }).length,
    rapier: Object.keys(c.modules).some((m) => m.includes('rapier3d-compat')),
    sdk: Object.keys(c.modules)
      .filter((id) => id.includes('/@ignite/sdk/'))
      .map((id) => id.split('/').pop())
      .sort(),
  }));
  if (bundle.filter((b) => b.rapier).length !== (control ? 0 : 1))
    throw Error('Unexpected Rapier dependency in ' + name);
  for (const chunk of chunks)
    for (const id of Object.keys(chunk.modules))
      if (/\/src\/(ignite|adapters)\//.test(id)) throw Error('Source path escaped into build');
  const lines = (file) =>
    text(root + '/' + file)
      .trim()
      .split('\n').length;
  report.push({
    name,
    sceneLines: lines(single ? 'main.ts' : name + '.ts'),
    totalTS: [...files, 'main.ts']
      .filter((f) => f.endsWith('.ts'))
      .reduce((n, f) => n + lines(f), 0),
    buildMs,
    dependencies,
    bundle,
    gzipBytes: bundle.reduce((n, c) => n + c.gzip, 0),
    brotliBytes: bundle.reduce((n, c) => n + c.brotli, 0),
    jsBytes: chunks.reduce((n, c) => n + new TextEncoder().encode(c.code).length, 0),
  });
}
console.info(report);
json(dest + '/sizes.json', report);
const probe = resolve(dest, 'probe');
mkdirSync(probe, { recursive: true });
cpSync('tests/browser/sdk-probe.ts', probe + '/main.ts');
cpSync('tests/browser/terrain-worker.ts', probe + '/terrain-worker.ts');
writeFileSync(
  probe + '/index.html',
  '<html><body><canvas></canvas><script type="module" src="./main.ts"></script></body></html>',
);
await build({
  configFile: false,
  root: probe,
  base: './',
  logLevel: 'error',
  build: { target: 'es2022' },
});
// Generate a minimal independent GLB containing one named node.
const payload = JSON.stringify({
  asset: { version: '2.0' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: 'marker', translation: [1, 2, 3] }],
});
const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4);
const data = new Uint8Array(20 + padded.length),
  view = new DataView(data.buffer);
[0x46546c67, 2, data.length, padded.length, 0x4e4f534a].forEach((v, i) =>
  view.setUint32(i * 4, v, true),
);
data.set(new TextEncoder().encode(padded), 20);
writeFileSync(probe + '/dist/marker.glb', data);
