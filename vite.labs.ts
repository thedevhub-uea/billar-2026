import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  base: './',
  publicDir: false,
  resolve: {
    alias: { '@ignite/sdk': fileURLToPath(new URL('./src/ignite/sdk', import.meta.url)) },
  },
  build: { outDir: '.ignite/labs', rollupOptions: { input: 'labs.html' } },
});
