import { build } from 'vite';
import process from 'node:process';
process.env.IGNITE_GAME_ONLY = '1';
await build({ build: { outDir: '.ignite/multiplayer' } });
