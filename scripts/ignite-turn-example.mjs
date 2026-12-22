import { cpSync, copyFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const folder = mkdtempSync('.ignite/turn-example-');
cpSync('.ignite/sdk', join(folder, 'node_modules/@ignite/sdk'), { recursive: true });
const example = join(folder, 'turns.mjs');
copyFileSync('examples/ignite/turns.mjs', example);
await import(pathToFileURL(example).href);
console.info('Private SDK turn consumer passed');
