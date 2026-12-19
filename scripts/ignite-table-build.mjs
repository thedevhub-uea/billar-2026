import { build } from 'vite';
import { resolve } from 'node:path';
await build({
  configFile: false,
  publicDir: false,
  resolve: { alias: { '@shared': resolve('shared') } },
  build: {
    ssr: 'src/adapters/ignite/online.ts',
    outDir: '.ignite/table',
    rollupOptions: { output: { entryFileNames: 'online.js' } },
  },
});
await build({
  configFile: false,
  publicDir: false,
  resolve: { alias: { '@ignite/sdk': resolve('src/ignite/sdk') } },
  build: {
    ssr: 'src/labs/track.ts',
    outDir: '.ignite/table',
    emptyOutDir: false,
    rollupOptions: { output: { entryFileNames: 'track.js' } },
  },
});
