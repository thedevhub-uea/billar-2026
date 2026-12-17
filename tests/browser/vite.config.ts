import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: projectRoot,
  base: './',
  resolve: { alias: { '@shared': fileURLToPath(new URL('../../shared', import.meta.url)) } },
  build: {
    outDir: fileURLToPath(new URL('../../.worker-test-dist', import.meta.url)),
    emptyOutDir: true,
    rollupOptions: {
      input: fileURLToPath(new URL('./worker-harness.html', import.meta.url)),
    },
  },
});
