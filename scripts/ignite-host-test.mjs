import { host } from './ignite-host.mjs';
import { WebSocket } from 'ws';
import { strict as assert } from 'node:assert';
import { once } from 'node:events';

const server = await host();
const url = 'ws://' + server.address + '/sync';
const origin = 'http://' + server.address;
const watchdog = setTimeout(() => {
  throw Error('Local transport test timed out');
}, 12000);
try {
  const blocked = new WebSocket(url, { origin: 'http://localhost' });
  await assert.rejects(once(blocked, 'open'));
  for (const name of ['envelope', 'binary', 'oversize', 'idle', 'rate']) {
    const client = new WebSocket(url, { origin });
    await once(client, 'open');
    const end = once(client, 'close');
    if (name === 'envelope') client.send('{}');
    if (name === 'binary') client.send(new Uint8Array(1));
    if (name === 'oversize') client.send(' '.repeat(2049));
    if (name === 'rate') {
      client.send(JSON.stringify({ v: 1, type: 'hello', room: 'test' }));
      await once(client, 'message');
      for (let i = 0; i < 100; i++) client.send(JSON.stringify({ v: 1, type: 'ping', time: i }));
    }
    const [code] = await end;
    assert.ok([1006, 1008, 1009].includes(code), name);
    console.info(name, code);
  }
  assert.equal(server.authority.connections, 0);
} finally {
  clearTimeout(watchdog);
  await server.close();
}
