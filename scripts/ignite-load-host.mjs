// Loopback-only measurement helper. IPC never crosses the socket API.
import { fork } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { host } from './ignite-host.mjs';

function inspect(server) {
  const { authority, profile, stats } = server;
  return {
    tick: authority.tick,
    connections: authority.connections,
    rooms: authority.roomCount,
    stats: { ...stats },
    profile: profile.report(),
    samples: profile.samples('server.tick'),
    memory: process.memoryUsage(),
    cpu: process.cpuUsage(),
  };
}
export async function loadHost(hz, isolated) {
  if (!isolated) {
    const server = await host({ hz, replicate: Math.min(hz, 20) });
    return { address: server.address, sample: async () => inspect(server), close: server.close };
  }
  const child = fork(new URL(import.meta.url), [String(hz)]);
  const exit = once(child, 'exit');
  const message = async () => {
    const signal = AbortSignal.timeout(10000);
    try {
      return (await once(child, 'message', { signal }))[0];
    } catch (error) {
      child.kill();
      throw error;
    }
  };
  return {
    address: await message(),
    sample: () => {
      const result = message();
      child.send('sample');
      return result;
    },
    close: async () => {
      if (child.connected) child.send('stop');
      await exit;
    },
  };
}
if (process.send && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const hz = Number(process.argv[2]);
  const server = await host({ hz, replicate: Math.min(hz, 20) });
  process.once('disconnect', () => void server.close());
  process.on('message', (event) => {
    if (event === 'sample') process.send?.(inspect(server));
    if (event === 'stop') process.disconnect();
  });
  process.send(server.address);
}
