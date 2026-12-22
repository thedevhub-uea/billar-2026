import type { ServerOptions } from 'vite';

// Keep Vite 8's default deny list when extending it with local IGNITE output.
// The laboratory and the private game host serve only their respective builds.
export const localFiles: ServerOptions = {
  fs: {
    strict: true,
    deny: [
      '.env',
      '.env.*',
      '*.{crt,pem,key,p12,pfx,cer,der}',
      '.npmrc',
      '.yarnrc.yml',
      '**/.git/**',
      '**/.ignite/**',
    ],
  },
  watch: { ignored: ['**/.ignite/**', '**/.worker-test-dist/**', '**/output/playwright/**'] },
};
