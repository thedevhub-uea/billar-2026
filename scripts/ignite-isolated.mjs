// Run via pnpm after generating templates. Each build has its own dependency tree.
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import process from 'node:process';
import { chromium } from '@playwright/test';
import sirv from 'sirv';

const starters = process.argv.includes('--starters');
const source = resolve(starters ? '.ignite/starters' : '.ignite/templates');
const manifest = JSON.parse(readFileSync(join(source, 'sizes.json'), 'utf8'));
const projects = starters ? manifest.projects : manifest;
const pnpm = process.env.npm_execpath;
if (!pnpm || projects.length !== (starters ? 9 : 7))
  throw Error('Run pnpm templates and pnpm test:consumers');
const offline = !process.argv.includes('--prime-cache');
const browser = await chromium.launch();
const result = {
  schema: 1,
  offline,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  version: browser.version(),
  headless: true,
  node: process.version,
  arch: process.arch,
  platform: process.platform,
  projects: [],
};
try {
  for (const { name } of projects) {
    if (!/^[a-z]+$/.test(name)) throw Error('Unexpected project name');
    const cwd = mkdtempSync(join(tmpdir(), 'ignite-consumer-'));
    try {
      for (const file of readdirSync(join(source, name))) {
        if (
          ['node_modules', 'pnpm-lock.yaml'].includes(file) ||
          (file === 'dist' && name !== 'server')
        )
          continue;
        cpSync(join(source, name, file), join(cwd, file), { recursive: true });
      }
      const run = (...args) =>
        execFileSync(process.execPath, [pnpm, ...args], {
          cwd,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        });
      const t = performance.now();
      run(
        'install',
        '--ignore-scripts',
        '--no-frozen-lockfile',
        offline ? '--offline' : '--prefer-offline',
      );
      const installed = performance.now();
      if (name === 'visual' && existsSync(join(cwd, 'node_modules/@dimforge/rapier3d-compat')))
        throw Error('Unexpected physics peer');
      run('run', 'build');
      const built = performance.now();
      if (starters) {
        const network = ['multiplayer', 'server'].includes(name);
        if (
          (network || name === 'prediction') &&
          ['three', '@dimforge/rapier3d-compat'].some((p) =>
            existsSync(join(cwd, 'node_modules', p)),
          )
        )
          throw Error('Unexpected graphics or physics dependency');
        const directory = join(cwd, 'dist');
        // Only network clients run on the authoritative host. The standalone
        // physics consumer needs WASM and uses the existing static test server.
        const running = network
          ? await (
              await import(
                name === 'server' ? pathToFileURL(join(cwd, 'host.mjs')).href : './ignite-host.mjs'
              )
            ).host({ serve: true, directory })
          : await standalone(directory);
        const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
        try {
          const errors = [];
          page.on('pageerror', (e) => errors.push(e.message));
          page.on('console', (e) => {
            if (e.type() === 'error') errors.push(e.text());
          });
          const origin = 'http://' + running.address;
          await page.route('**/*', (route) =>
            new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
          );
          await page.goto(origin);
          if (network || name === 'prediction')
            await page.waitForFunction(() => document.querySelector('canvas').width === 960);
          else await page.waitForFunction(() => document.querySelector('canvas').width >= 400);
          await page.evaluate(
            () =>
              new Promise((done) =>
                requestAnimationFrame(() => requestAnimationFrame(() => done(true))),
              ),
          );
          if (network)
            for (let i = 0; i < 50 && !running.authority.connections; i++)
              await new Promise((r) => setTimeout(r, 20));
          if (network && running.authority.connections !== 1) throw Error('Handshake');
          if (errors.length) throw Error(errors.join(', '));
          result.projects.push({
            name,
            installMs: installed - t,
            buildMs: built - installed,
            connections: running.authority?.connections ?? 0,
            errors,
          });
          console.info(name, Math.round(built - installed), 'ms');
        } finally {
          await page.close();
          await running.close();
        }
        continue;
      }
      const server = createServer(sirv(join(cwd, 'dist')));
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const page = await browser.newPage();
      try {
        const origin = 'http://127.0.0.1:' + server.address().port;
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        page.on('response', (r) => {
          if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
        });
        page.on('requestfailed', (r) => errors.push(r.url()));
        await page.route('**/*', (route) =>
          new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
        );
        await page.goto(origin + '/');
        await page.waitForSelector('canvas[data-engine]');
        if (name !== 'first' && name !== 'visual')
          await page.waitForFunction(() =>
            document.querySelector('#meter')?.textContent?.includes('fps'),
          );
        const resources = await page.evaluate(() =>
          performance.getEntriesByType('resource').map((e) => ({
            file: new URL(e.name).pathname,
            bytes: e.decodedBodySize,
          })),
        );
        if (errors.length) throw Error(errors.join(', '));
        const stats = {
          name,
          installMs: installed - t,
          buildMs: built - installed,
          resources,
          errors,
        };
        result.projects.push(stats);
        console.info(name, Math.round(stats.buildMs), 'ms', resources.length, 'resources');
      } finally {
        await page.close();
        server.close();
      }
    } finally {
      // Only remove the fresh directory returned by mkdtempSync for this run.
      rmSync(cwd, { recursive: true, force: true, maxRetries: 3 });
    }
  }
  writeFileSync(join(source, 'isolated.json'), JSON.stringify(result, null, 2) + '\n');
} finally {
  await browser.close();
}
async function standalone(directory) {
  const server = createServer(sirv(directory));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    address: '127.0.0.1:' + server.address().port,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
