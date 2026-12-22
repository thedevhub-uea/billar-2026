import { build } from 'vite';
import { resolve } from 'node:path';
await build({
  configFile: false,
  publicDir: false,
  resolve: { alias: { '@shared': resolve('shared') } },
  build: {
    ssr: true,
    outDir: '.ignite/table',
    rollupOptions: {
      input: {
        online: 'src/adapters/ignite/online.ts',
        duel: 'src/adapters/ignite/duel-authority.ts',
      },
      output: { entryFileNames: '[name].js' },
    },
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
