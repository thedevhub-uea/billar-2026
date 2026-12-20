import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { host } from './ignite-host.mjs';
import { SessionAuthority } from '../.ignite/sdk/sessions.js';
import {
  action,
  snapshot,
  nickname,
  configuration,
  deal,
  duelDelta,
} from '../.ignite/table/duel.js';
import { roomStore } from './ignite-room-store.mjs';
import { turnPool } from './ignite-turn-pool.mjs';
import { config } from './multiplayer-config.mjs';

const uint = z.number().int().nonnegative();
const room = z.string().regex(/^[0-9a-f]{12}$/),
  secret = z.string().regex(/^[0-9a-f]{64}$/);
const base = { v: z.literal(1) };
const login = { ...base, delta: z.literal(true).optional() };
const revision = { revision: uint, seq: uint };
const message = z.discriminatedUnion('type', [
  z.strictObject({
    ...login,
    type: z.literal('create'),
    name: nickname,
    access: z.string().max(128),
    config: configuration,
  }),
  z.strictObject({ ...login, type: z.literal('join'), name: nickname, room, invitation: secret }),
  z.strictObject({ ...login, type: z.literal('resume'), room, ticket: secret }),
  z.strictObject({ ...base, type: z.literal('ping'), time: uint }),
  z.strictObject({ ...base, type: z.literal('leave') }),
  z.strictObject({ ...base, type: z.enum(['ready', 'again', 'settled']), ...revision }),
  z.strictObject({ ...base, type: z.enum(['action', 'preview']), ...revision, data: action }),
]);
const record = z.strictObject({
  room,
  game: snapshot,
  revision: uint,
  started: uint,
  expires: uint,
  config: configuration,
  seats: z.array(z.strictObject({ name: nickname, digest: secret, until: uint })).length(2),
});
const hash = (value) => createHash('sha256').update(value).digest();
export async function serve(policy, directory = '.ignite/private-rooms/' + policy.mode) {
  const pool = turnPool(new URL('./duel-worker.mjs', import.meta.url));
  const storage = policy.secret
    ? roomStore(directory, policy.secret, (r) => record.parse(r))
    : undefined;
  const sessions = new SessionAuthority({
    parse: (text) => message.parse(JSON.parse(text)),
    token: () => randomBytes(32).toString('hex'),
    authorize: (key) => timingSafeEqual(hash(key), hash(policy.access)),
    digest: (value) => hash(value).toString('hex'),
    maxRooms: policy.rooms,
    ttl: policy.ttl,
    grace: policy.grace,
    commit: storage?.commit,
    game: {
      start: deal,
      delta: duelDelta,
      resolve: pool.run,
      canAct: (g, i, d) =>
        i === (g.turn === 'player' ? 0 : 1) && g.phase === ('place' in d ? 'placing' : 'aiming'),
      canPreview: (g, i, d) =>
        g.phase === 'aiming' && i === (g.turn === 'player' ? 0 : 1) && 'shot' in d,
      over: (g) => g.phase === 'game_over',
      forfeit: (game, winner) => ({
        ...game,
        phase: 'game_over',
        winner: winner ? 'cpu' : 'player',
      }),
    },
  });
  for (const row of storage?.load(policy.rooms) ?? []) sessions.restore(row);
  const service = await host({
    sessions,
    policy,
    serve: true,
    port: policy.port,
    directory: '.ignite/multiplayer',
  });
  return {
    ...service,
    close: async () => {
      await service.close();
      pool.close();
    },
  };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const command = process.argv[2] ?? 'local';
  const check = ['status', 'doctor'].includes(command);
  try {
    const policy = config(
      check ? (process.env.IGNITE_NETWORK_MODE ?? 'local') : command,
      process.env,
    );
    if (command === 'doctor')
      console.info(
        'Validated',
        policy.mode,
        policy.port,
        'TLS',
        !!policy.tls,
        'Persistence',
        !!policy.secret,
      );
    else if (command === 'status') {
      const response = await fetch(policy.origin + '/status', {
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw Error('Unavailable');
      const { version, mode, rooms, players, maintenance, uptime } = await response.json();
      console.info({ version, mode, rooms, players, maintenance, uptime });
    } else {
      const server = await serve(policy);
      const report = () =>
        console.info({
          mode: policy.mode,
          port: policy.port,
          ...server.authority.status,
          uptime: Math.round(process.uptime()),
          rssMiB: Math.round(process.memoryUsage().rss / 1048576),
          rx: server.stats.rx,
          tx: server.stats.tx,
        });
      report();
      const timer = policy.log === 'info' ? setInterval(report, 30000) : undefined;
      const stop = async () => {
        clearInterval(timer);
        await server.close();
        console.info('Stopped');
      };
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
      process.on('message', (m) => {
        if (m === 'sample')
          process.send?.({
            uptime: process.uptime(),
            rss: process.memoryUsage().rss,
            cpu: process.cpuUsage(),
            status: server.authority.status,
            traffic: server.stats,
            profile: server.profile.report(),
          });
        if (m === 'stop') void stop().then(() => process.disconnect());
      });
      process.send?.('ready');
    }
  } catch (error) {
    const reason = /^[A-Z_/]+$/.test(error.message)
      ? error.message
      : 'check endpoint, port, certificates and storage';
    console.error('IGNITE startup or status failed:', reason);
    process.exitCode = 1;
  }
}
