import { readFileSync, writeFileSync } from 'node:fs';
const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
const entries = [
  'index',
  'graphics',
  'physics',
  'assets',
  'webgpu',
  'game',
  'performance',
  'gpu',
  'authority',
  'sessions',
  'network',
  'rendering',
];
const manifest = {
  name: '@ignite/sdk',
  version: '0.1.0-alpha.4',
  private: true,
  type: 'module',
  sideEffects: false,
  exports: Object.fromEntries(
    entries.map((n) => [
      n === 'index' ? '.' : './' + n,
      { types: './' + n + '.d.ts', import: './' + n + '.js' },
    ]),
  ),
  peerDependencies: {
    three: dependencies.three,
    '@types/three': devDependencies['@types/three'],
    '@dimforge/rapier3d-compat': dependencies['@dimforge/rapier3d-compat'],
  },
  peerDependenciesMeta: {
    three: { optional: true },
    '@types/three': { optional: true },
    '@dimforge/rapier3d-compat': { optional: true },
  },
};
writeFileSync('.ignite/sdk/package.json', JSON.stringify(manifest, null, 2) + '\n');
for (const name of ['three', '@dimforge/rapier3d-compat'])
  writeFileSync(
    '.ignite/sdk/' + name.split('/').pop() + '-LICENSE.txt',
    readFileSync('node_modules/' + name + '/LICENSE'),
  );
