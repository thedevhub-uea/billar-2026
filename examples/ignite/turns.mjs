// In-memory, trusted test participants. A network host must supply its own closed decoder.
import { SessionAuthority } from '@ignite/sdk/sessions';
import { randomBytes, createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';

const token = () => randomBytes(32).toString('hex');
const owner = token();
const game = {
  start: () => ({ stones: 3, turn: 0 }),
  over: (state) => !state.stones,
  async resolve(state, seat, count) {
    if (seat !== state.turn || ![1, 2].includes(count) || count > state.stones)
      throw Error('Illegal move');
    return {
      game: {
        stones: state.stones - count,
        turn: 1 - seat,
        winner: count === state.stones ? seat : null,
      },
    };
  },
  forfeit: (_, winner) => ({ stones: 0, winner }),
};
const authority = new SessionAuthority({
  token,
  digest: (value) => createHash('sha256').update(value).digest('hex'),
  authorize: (value) => value === owner,
  parse: JSON.parse,
  maxRooms: 1,
  ttl: 60000,
  grace: 5000,
  game,
});
const client = () => {
  const inbox = [];
  const link = {
    send: (text) => inbox.push(JSON.parse(text)),
    buffered: 0,
    close: () => authority.disconnect(link),
  };
  return { inbox, send: (packet) => assert.ok(authority.receive(link, JSON.stringify(packet))) };
};
const a = client(),
  b = client();
a.send({ type: 'create', access: owner, config: null, name: 'A' });
const { room, invitation } = a.inbox[0];
b.send({ type: 'join', room, invitation, name: 'B' });
for (const p of [a, b]) p.send({ type: 'ready', seq: 1, revision: 0 });
a.send({ type: 'action', seq: 2, revision: 1, data: 2 });
await setImmediate();
b.send({ type: 'action', seq: 2, revision: 2, data: 1 });
await setImmediate();
for (const p of [a, b]) assert.equal(p.inbox.at(-1).game.winner, 1);
a.send({ type: 'leave' });
assert.equal(authority.status.rooms, 0);
authority.dispose();
