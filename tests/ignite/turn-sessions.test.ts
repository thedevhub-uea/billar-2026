import { it, expect } from 'vitest';
import {
  SessionAuthority,
  type SessionMessage,
  type SessionOptions,
} from '../../src/ignite/sdk/sessions';
function arena(initial = 1, commit?: SessionOptions<null, number, number>['commit']) {
  let time = 0,
    id = 0;
  const host = new SessionAuthority<null, number, number>({
    parse: (text) => JSON.parse(text),
    token: () => String(++id).padStart(12, '0'),
    digest: (t) => 'hash' + t,
    authorize: (key) => key === 'test',
    now: () => time,
    ttl: 30000,
    grace: 1000,
    maxRooms: 2,
    commit,
    game: {
      start: () => initial,
      canAct: (_, seat) => seat === 0,
      over: (n) => n > 1,
      resolve: (n, seat, x) => {
        if (seat !== 0 || x < 0) throw Error();
        return Promise.resolve({ game: n + x });
      },
      forfeit: (_, winner) => winner + 10,
    },
  });
  function peer() {
    const inbox: Record<string, unknown>[] = [];
    const link = {
      send: (text: string) => inbox.push(JSON.parse(text)),
      close: () => {
        host.disconnect(link);
      },
      buffered: 0,
    };
    return {
      link,
      inbox,
      send: (m: SessionMessage<null, number>) => host.receive(link, JSON.stringify(m)),
    };
  }
  const a = peer(),
    b = peer();
  a.send({ type: 'create', config: null, name: 'A', access: 'test' });
  const { room, invitation } = a.inbox[0] as { room: string; invitation: string };
  b.send({ type: 'join', room, invitation, name: 'B' });
  for (const p of [a, b]) p.send({ type: 'ready', seq: 1, revision: 0 });
  return {
    host,
    a,
    b,
    peer,
    room,
    elapse: (ms: number) => {
      time += ms;
    },
    advance: (ms: number) => {
      time += ms;
      host.step();
    },
  };
}
it('preserves the exact stored seat shape for adapters without an identity provider', () => {
  const keys: string[][] = [];
  arena(1, (_, row) => {
    for (const seat of row!.seats) keys.push(Object.keys(seat).sort());
  });
  expect(keys).toEqual([
    ['digest', 'name', 'until'],
    ['digest', 'name', 'until'],
  ]);
});
it('reserves the seat, rotates twice and expires only after grace', () => {
  const { host, a, b, advance, room, peer } = arena();
  b.link.close();
  advance(999);
  expect(host.status.players).toBe(1);
  expect(a.inbox.at(-1)?.waiting).toBe(true);
  let ticket = b.inbox[0]!.ticket as string;
  for (let i = 0; i < 2; i++) {
    const p = peer();
    expect(p.send({ type: 'resume', room, ticket })).toBe(true);
    ticket = p.inbox[0]!.ticket as string;
    p.link.close();
  }
  advance(1001);
  expect(a.inbox.at(-1)).toMatchObject({ type: 'closed', forfeit: true, game: 10 });
  expect(peer().send({ type: 'resume', room, ticket })).toBe(false);
  expect(host.status.rooms).toBe(0);
});
it('ends both connected seats at the room deadline without assigning a loss', () => {
  const { a, b, host, advance } = arena();
  advance(30000);
  for (const p of [a, b])
    expect(p.inbox.at(-1)).toMatchObject({
      type: 'closed',
      reason: 'expired',
      forfeit: false,
      game: 1,
    });
  expect(host.status.rooms).toBe(0);
});
it('gives the room deadline priority when the grace period reaches it', () => {
  const { a, b, elapse } = arena();
  elapse(29900);
  b.link.close();
  elapse(100);
  a.send({ type: 'leave' });
  expect(a.inbox.at(-1)).toMatchObject({ reason: 'expired', forfeit: false, game: 1 });
});
it('discards a late worker result even before the next tick', async () => {
  const { a, elapse } = arena();
  a.send({ type: 'action', seq: 2, revision: 1, data: 1 });
  elapse(30000);
  await Promise.resolve();
  expect(a.inbox.at(-1)).toMatchObject({ reason: 'expired', forfeit: false, game: 1 });
});
it('supports zero as a game state and reserves shared resources for the active turn', async () => {
  const { a, b } = arena(0);
  for (let seq = 2; seq <= 6; seq++) {
    expect(b.send({ type: 'action', seq, revision: 1, data: 5 })).toBe(false);
    expect(b.inbox.at(-1)?.code).toBe('command');
  }
  expect(a.send({ type: 'action', seq: 2, revision: 1, data: 1 })).toBe(true);
  await Promise.resolve();
  expect(a.inbox.at(-1)).toMatchObject({ revision: 2, game: 1 });
});
it('allows retry after an adapter throws before scheduling its worker', async () => {
  const { a } = arena();
  a.send({ type: 'action', seq: 2, revision: 1, data: -1 });
  expect(a.inbox.at(-1)).toMatchObject({ revision: 1, busy: false });
  expect(a.send({ type: 'action', seq: 3, revision: 1, data: 1 })).toBe(true);
  await Promise.resolve();
  expect(a.inbox.at(-1)).toMatchObject({ revision: 2, game: 2 });
});
it('enters maintenance before broadcasting an uncommitted revision', async () => {
  let unavailable = false;
  const { host, a, b, advance, peer } = arena(1, () => {
    if (unavailable) throw Error('Storage unavailable');
  });
  unavailable = true;
  a.send({ type: 'action', seq: 2, revision: 1, data: 1 });
  await Promise.resolve();
  expect(host.status.maintenance).toBe(true);
  for (const p of [a, b]) expect(p.inbox.at(-1)?.revision).toBe(1);
  advance(33);
  for (const p of [a, b])
    expect(p.inbox.at(-1)).toMatchObject({ type: 'closed', reason: 'maintenance', forfeit: false });
  const c = peer();
  expect(c.send({ type: 'create', name: 'C', access: 'test', config: null })).toBe(false);
  expect(c.inbox.at(-1)?.code).toBe('maintenance');
});
it('rotates on result and requires both rematch votes', async () => {
  const { a, b, room, peer } = arena();
  a.send({ type: 'action', seq: 2, revision: 1, data: 1 });
  await Promise.resolve();
  const c = peer();
  c.send({ type: 'resume', room, ticket: b.inbox[0]!.ticket as string });
  expect(c.inbox.at(-1)?.game).toBe(2);
  expect(b.send({ type: 'again', seq: 2, revision: 2 })).toBe(false);
  a.send({ type: 'again', seq: 3, revision: 2 });
  expect(a.inbox.at(-1)?.revision).toBe(2);
  c.send({ type: 'again', seq: 1, revision: 2 });
  expect(a.inbox.at(-1)).toMatchObject({ start: true, revision: 3, game: 1 });
});
it('evicts slow links and caps lifetime even while connected', () => {
  const { b, advance, host } = arena();
  b.link.buffered = 150000;
  b.send({ type: 'ping', time: 0 });
  expect(host.status.players).toBe(1);
  advance(30000);
  expect(host.status.rooms).toBe(0);
});
it('cleans up 100 create/leave cycles', () => {
  const { a, host, peer } = arena();
  a.send({ type: 'leave' });
  for (let i = 0; i < 100; i++) {
    const p = peer();
    expect(p.send({ type: 'create', name: 'A', access: 'test', config: null })).toBe(true);
    p.send({ type: 'leave' });
    expect(host.status).toEqual({ players: 0, rooms: 0, maintenance: false });
  }
});
