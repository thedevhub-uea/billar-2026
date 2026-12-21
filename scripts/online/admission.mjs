// Controlled, loopback-only admission checks. Uses the real default service limits.
import { WebSocket } from 'ws';
import { fork, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { fixture } from './fixture.mjs';
import { root, audit } from './verify.mjs';
audit();
const { env } = fixture('https://game.test', 4296);
execFileSync(process.execPath, [join(root, 'service/main.mjs'), 'migrate'], {
  env: { ...env, SystemRoot: process.env.SystemRoot, PATH: process.env.PATH },
});
const child = fork(join(root, 'service/main.mjs'), ['start'], {
  env: { ...env, SystemRoot: process.env.SystemRoot, PATH: process.env.PATH },
});
const address = 'ws://127.0.0.1:4296/online/sync';
const waves = [];
function open(origin = env.IGNITE_ORIGIN, proto = 'https', host = 'game.test', from = 1) {
  return new Promise((resolve) => {
    const client = new WebSocket(address, {
      origin,
      headers: { Host: host, 'X-Forwarded-Proto': proto, 'X-Forwarded-For': '203.0.113.' + from },
      handshakeTimeout: 2000,
    });
    client.once('open', () => resolve(client));
    client.on('error', () => resolve(null));
  });
}
async function status() {
  child.send('sample');
  return (await once(child, 'message'))[0];
}
try {
  assert.equal((await Promise.race([once(child, 'message'), once(child, 'exit')]))[0], 'ready');
  for (const args of [
    ['https://other.test'],
    [undefined, 'http'],
    [undefined, undefined, 'other.test'],
  ])
    assert.equal(await open(...args), null);
  const peer = await open();
  const ended = once(peer, 'close');
  peer.send('x'.repeat(2049));
  await ended.catch(() => {});
  const denied = await open();
  const closed = once(denied, 'close');
  denied.send(JSON.stringify({ type: 'profile', v: 1 }));
  assert.equal((await closed)[0], 1008);
  await wait(1100);
  // One address cannot take every place.
  const crowd = (await Promise.all(Array.from({ length: 12 }, () => open()))).filter(Boolean);
  assert.equal(crowd.length, 8);
  await Promise.all(crowd.map((ws) => (ws.close(), once(ws, 'close'))));
  const player = (i) => open(undefined, undefined, undefined, (i % 250) + 1);
  for (const requested of [2, 4, 8, 16, 32, 64, 128, 256]) {
    await wait(1100);
    const start = performance.now();
    const clients = (
      await Promise.all(Array.from({ length: requested }, (_, i) => player(i)))
    ).filter(Boolean);
    const elapsed = Math.round(performance.now() - start);
    assert.equal(clients.length, Math.min(12, requested));
    // No transcript or credential is written to the report.
    await Promise.all(
      clients.map(async (ws) => {
        const m = once(ws, 'message');
        ws.send(
          JSON.stringify({
            type: 'login',
            v: 1,
            protocol: 2,
            identity: { kind: 'guest', name: 'QA' },
          }),
        );
        assert.equal(JSON.parse((await m)[0].toString()).type, 'authenticated');
      }),
    );
    const sample = await status();
    assert.equal(sample.status.online, clients.length);
    assert.equal(sample.status.rooms, 0);
    waves.push({
      requested,
      accepted: clients.length,
      rejected: requested - clients.length,
      elapsed,
      sample,
    });
    await Promise.all(
      clients.map((ws) => {
        const done = once(ws, 'close');
        ws.close();
        return done;
      }),
    );
    if (requested === 64) await wait(60000); // respect the fixed guest registration budget
  }
  assert.equal((await status()).status.online, 0);
  writeFileSync('.ignite/admission.json', JSON.stringify(waves));
  console.info('Admission passed', waves.length);
} finally {
  if (child.connected) {
    child.send('stop');
    await once(child, 'exit');
  }
}
