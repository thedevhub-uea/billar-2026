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
function timed(idle: { lobby: number; turn: number }) {
  let time = 0,
    id = 0;
  const host = new SessionAuthority<null, number, number>({
    parse: (text) => JSON.parse(text),
    token: () => String(++id).padStart(12, '0'),
    digest: (t) => 'hash' + t,
    authorize: () => true,
    now: () => time,
    ttl: 60000,
    grace: 5000,
    maxRooms: 1,
    idle,
    game: {
      start: () => 0,
      turn: (n) => n % 2,
      over: (n) => n >= 10,
      resolve: (n) => Promise.resolve({ game: n + 1 }),
      forfeit: (_, winner) => winner + 10,
    },
  });
  const peer = () => {
    const inbox: Record<string, unknown>[] = [];
    const link = {
      send: (text: string) => inbox.push(JSON.parse(text)),
      close: () => host.disconnect(link),
      buffered: 0,
    };
    return {
      link,
      last: (type: string) => inbox.findLast((m) => m.type === type)!,
      send: (m: SessionMessage<null, number>) => host.receive(link, JSON.stringify(m)),
    };
  };
  const a = peer(),
    b = peer();
  a.send({ type: 'create', config: null, name: 'A', access: '' });
  const { room, invitation } = a.last('welcome') as { room: string; invitation: string };
  return {
    host,
    a,
    b,
    peer,
    room,
    join: () => b.send({ type: 'join', room, invitation, name: 'B' }),
    ready: () => [a, b].map((p) => p.send({ type: 'ready', seq: 1, revision: 0 })),
    advance: (ms: number) => {
      time += ms;
      host.step();
    },
  };
}
it('closes a waiting room after its limit and restarts the clock when a rival joins', () => {
  const s = timed({ lobby: 1000, turn: 1000 });
  s.advance(900);
  expect(s.join()).toBe(true);
  s.advance(900);
  expect(s.host.status.rooms).toBe(1);
  s.advance(101);
  expect(s.a.last('closed')).toMatchObject({ reason: 'idle', forfeit: false });
  expect(s.host.status.rooms).toBe(0);
});
it('forfeits the seat that stalls, counts each turn apart and announces the time left', async () => {
  const s = timed({ lobby: 1000, turn: 2000 });
  s.join();
  s.ready();
  expect(s.a.last('state').left).toBe(2000);
  s.advance(1500);
  s.a.send({ type: 'action', seq: 2, revision: 1, data: 0 });
  await Promise.resolve();
  await Promise.resolve();
  expect(s.b.last('state')).toMatchObject({ game: 1, left: 2000 });
  s.advance(1500);
  expect(s.host.status.rooms).toBe(1);
  s.advance(501);
  // The second seat had to act, so the first one wins.
  expect(s.a.last('closed')).toMatchObject({ reason: 'idle', forfeit: true, game: 10 });
});
it('pauses the turn clock while a seat is reserved', () => {
  const s = timed({ lobby: 1000, turn: 1000 });
  s.join();
  s.ready();
  s.advance(800);
  const { ticket } = s.a.last('welcome') as { ticket: string };
  s.a.link.close();
  s.advance(4000);
  const back = s.peer();
  back.send({ type: 'resume', room: s.room, ticket });
  expect(back.last('state').left).toBe(200);
});
it('requires a turn reader and positive limits', () => {
  const options = {
    parse: JSON.parse,
    token: () => '',
    digest: (t: string) => t,
    authorize: () => true,
    maxRooms: 1,
    ttl: 2000,
    grace: 1000,
    game: {
      start: () => 0,
      over: () => false,
      forfeit: () => 0,
      resolve: () => Promise.resolve({ game: 0 }),
    },
  };
  expect(() => new SessionAuthority({ ...options, idle: { lobby: 1, turn: 1 } })).toThrow();
  const game = { ...options.game, turn: () => 0 };
  expect(() => new SessionAuthority({ ...options, game, idle: { lobby: 0, turn: 1 } })).toThrow();
});
it('honours the previous ticket until its holder uses the new one', () => {
  const { host, a, room, peer } = arena();
  const { ticket } = a.inbox[0] as { ticket: string };
  for (let lost = 0; lost < 3; lost++) {
    const p = peer();
    expect(p.send({ type: 'resume', room, ticket })).toBe(true);
    p.link.close();
  }
  const p = peer();
  p.send({ type: 'resume', room, ticket });
  p.send({ type: 'ping', time: 1 });
  p.link.close();
  expect(peer().send({ type: 'resume', room, ticket })).toBe(false);
  expect(peer().send({ type: 'resume', room, ticket: p.inbox[0]!.ticket as string })).toBe(true);
  expect(host.status.players).toBe(2);
});
