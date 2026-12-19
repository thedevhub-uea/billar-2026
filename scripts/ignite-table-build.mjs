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
