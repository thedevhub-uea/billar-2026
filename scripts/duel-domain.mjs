import { z } from 'zod';
import {
  action,
  snapshot,
  nickname,
  configuration,
  deal,
  duelDelta,
  fieldDelta,
} from '../.ignite/table/duel.js';

export { configuration, nickname, snapshot, action };
const uint = z.number().int().nonnegative();
const room = z.string().regex(/^[0-9a-f]{12}$/),
  secret = z.string().regex(/^[0-9a-f]{64}$/);
const base = { v: z.literal(1) };
const login = { ...base, delta: z.literal(true).optional() };
const revision = { revision: uint, seq: uint };
export const message = z.discriminatedUnion('type', [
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
export const record = z.strictObject({
  room,
  game: snapshot,
  revision: uint,
  started: uint,
  expires: uint,
  config: configuration,
  seats: z.array(z.strictObject({ name: nickname, digest: secret, until: uint })).length(2),
});

export function adapter(pool, protocol = 1) {
  return {
    start: ({ variant, style }, seed) => deal({ variant, style }, seed),
    delta: protocol === 2 ? fieldDelta : duelDelta,
    resolve: pool.run,
    canAct: (g, i, d) =>
      i === (g.turn === 'player' ? 0 : 1) && g.phase === ('place' in d ? 'placing' : 'aiming'),
    canPreview: (g, i, d) =>
      g.phase === 'aiming' && i === (g.turn === 'player' ? 0 : 1) && 'shot' in d,
    over: (g) => g.phase === 'game_over',
    turn: (g) => (g.turn === 'player' ? 0 : 1),
    forfeit: (game, winner) => ({
      ...game,
      phase: 'game_over',
      winner: winner ? 'cpu' : 'player',
    }),
  };
}
