/// <reference types="vitest/config" />
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { localFiles } from './vite.local.ts';
import { workerText } from './vite.workers.ts';

export default defineConfig({
  define: {
    'import.meta.env.GAME_STANDALONE': JSON.stringify(process.env.IGNITE_GAME_ONLY === '1'),
  },
  build: {
    rollupOptions: {
      input: process.env.IGNITE_GAME_ONLY === '1' ? ['index.html'] : ['index.html', 'debug.html'],
    },
  },
  base: process.env.PUBLIC_BASE_PATH ?? './',
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  server: {
    ...localFiles,
    port: 5173,
    // In development, API calls go to the local Django server (see backend/README.md).
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
  plugins: [
    workerText(),
    VitePWA({
      // Keep a running match on its current assets until the last tab closes.
      registerType: process.env.IGNITE_GAME_ONLY === '1' ? 'prompt' : 'autoUpdate',
      includeAssets: ['icons/favicon.svg'],
      manifest: {
        name: 'Pocket Chaos',
        short_name: 'Pocket Chaos',
        description: 'Billar arcade con progresión roguelike',
        lang: 'es',
        start_url: './',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#0b1a12',
        theme_color: '#0b1a12',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Everything needed to play is precached so the game works offline (RNF-11).
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ogg,mp3,woff2,glb,ktx2,wasm}'],
        // Text copies of the workers only serve sandboxed pages, which have no service worker.
        globIgnores: ['**/*.text.js'],
        // The account API must never be served from cache.
        navigateFallbackDenylist: [/debug\.html(?:\?|$)/, /\/(?:api|admin|online)\//],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'shared/**/*.ts'],
      exclude: ['src/main.ts', 'src/debug/**'],
      reporter: ['text', 'html'],
    },
  },
});
