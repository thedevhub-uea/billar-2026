// ESLint flat config for the whole repo.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Folders that must stay "pure TypeScript": no DOM, React or Three.js (RNF-05).
// This keeps the game logic testable in Node and usable from the CPU Web Worker.
const PURE_FOLDERS = [
  'shared/**/*.ts',
  'src/rules/**/*.ts',
  'src/scoring/**/*.ts',
  'src/run/**/*.ts',
  'src/abilities/**/*.ts',
  'src/ai/**/*.ts',
  'src/engine/**/*.ts',
];

// IGNITE is a self-contained engine that other projects can reuse: it must not know the game.
const IGNITE_INDEPENDENCE = {
  group: [
    '@shared',
    '@shared/*',
    '**/shared/**',
    '**/adapters/**',
    '**/engine/**',
    '**/storage/**',
    '**/api/**',
    '**/debug/**',
    '**/effects/**',
    '**/audio/**',
  ],
  message: 'IGNITE must not depend on Pocket Chaos. Connect it from src/adapters/ignite.',
};

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'juego/**',
      '.ignite/**',
      'output/playwright/**',
      'test-results/**',
      'dev-dist/**',
      '.worker-test-dist/**',
      'coverage/**',
      'node_modules/**',
      'backend/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      eqeqeq: ['error', 'always'],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: PURE_FOLDERS,
    languageOptions: {
      // No browser globals in the pure core: `window`, `document`, etc. become errors.
      globals: { ...globals.es2022 },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['three', 'three/*'], message: 'Pure core: Three.js only in render/.' },
            { group: ['react', 'react-dom', 'react/*'], message: 'Pure core: React only in ui/.' },
            {
              group: ['**/render/**', '**/ui/**', '**/cameras/**', '**/audio/**', '**/storage/**'],
              message: 'Pure core cannot depend on browser-only folders.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'indexedDB'],
    },
  },
  {
    files: ['src/ignite/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [IGNITE_INDEPENDENCE] }] },
  },
  {
    // The simulation uses Three.js maths only (Vector3): no DOM, no browser APIs, no scene code.
    files: ['src/ignite/sim/**/*.ts'],
    // Director also drives the camera Rig, so it is not pure simulation yet.
    ignores: ['src/ignite/sim/scenarios.ts'],
    languageOptions: { globals: { ...globals.es2022 } },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            IGNITE_INDEPENDENCE,
            {
              group: ['**/view/**', '**/ui/**', '**/audio'],
              message: 'The simulation cannot depend on rendering, interface or sound.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'indexedDB'],
    },
  },
  {
    files: ['tests/**/*.ts', 'vite.config.ts', 'eslint.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  prettier,
);
