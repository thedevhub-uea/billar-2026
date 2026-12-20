import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

import game from '../../vite.config.ts';
import { localFiles } from '../../vite.local.ts';
const projectRoot = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: projectRoot,
  server: localFiles,
  plugins: game.plugins,
  base: './',
  resolve: { alias: { '@shared': fileURLToPath(new URL('../../shared', import.meta.url)) } },
  build: {
    outDir: fileURLToPath(new URL('../../.worker-test-dist', import.meta.url)),
    emptyOutDir: true,
    rollupOptions: {
      input: ['index.html', fileURLToPath(new URL('./worker-harness.html', import.meta.url))],
    },
  },
});
