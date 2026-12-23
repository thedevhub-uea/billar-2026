// The packaged release behind a test double of the platform's proxy. Shared by the platform and visual checks.
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import { platformProxy } from './platform-proxy.mjs';
import { audit, root } from './verify.mjs';

export async function localTarget({ port = 4295, sandbox = true, gaming } = {}) {
  audit();
  const host = 'platform.test',
    prefix = '/proyectos/2026-2027/billar/web/';
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    IGNITE_ENV: 'test',
    IGNITE_ORIGIN: 'https://' + host,
    IGNITE_STORAGE_KEY: randomBytes(32).toString('hex'),
    PORT: String(port),
    DATA_DIR: mkdtempSync(resolve('.ignite/qa-')),
    BASE_PATH: prefix.slice(0, -1),
  };
  let service;
  async function start() {
    service = fork(join(root, 'service/main.mjs'), ['serve'], { env, silent: true });
    await once(service, 'message');
    for (let ready = false; !ready; await wait(100))
      ready = (await fetch('http://127.0.0.1:' + port + '/online/readyz')).ok;
  }
  async function kill() {
    // The platform removes the container without a grace period.
    const exit = once(service, 'exit');
    service.kill('SIGKILL');
    await exit;
  }
  await start();
  const proxy = await platformProxy({ upstream: port, host, prefix, sandbox, gaming });
  return { url: proxy.url, start, kill, close: () => (proxy.close(), kill()) };
}
