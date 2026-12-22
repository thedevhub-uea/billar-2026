import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { localFiles } from './vite.local.ts';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  server: localFiles,
  base: './',
  publicDir: false,
  plugins: [
    {
      name: 'ignite-notices',
      generateBundle() {
        for (const name of ['three', '@dimforge/rapier3d-compat'])
          this.emitFile({
            type: 'asset',
            fileName: 'licenses/' + name.split('/').pop() + '.txt',
            source: readFileSync('node_modules/' + name + '/LICENSE', 'utf8'),
          });
      },
    },
  ],
  resolve: {
    alias: { '@ignite/sdk': fileURLToPath(new URL('./src/ignite/sdk', import.meta.url)) },
  },
  build: { outDir: '.ignite/labs', rollupOptions: { input: ['labs.html', 'nexus.html'] } },
});
