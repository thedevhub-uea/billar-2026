import { it, expect, vi } from 'vitest';
import { Authority } from '../../src/ignite/sdk/authority';
import {
  Prediction,
  parseServer,
  parseClient,
  encode,
  type ClientMessage,
  type Frame,
  type ServerMessage,
} from '../../src/ignite/sdk/network';
function peer(a: Authority, room = 'a', ticket?: string, secret?: string, create?: boolean) {
  const frames: ServerMessage[] = [];
  const c = {
    buffered: 0,
    close: vi.fn(),
    send: (text: string) => frames.push(parseServer(text)!),
  };
  const send = (m: ClientMessage) => a.receive(c, encode(m));
  send({ type: 'hello', room, ticket, secret, create });
  const welcome = frames[0];
  return { c, frames, send, welcome: welcome?.type === 'welcome' ? welcome : undefined };
}
it('keeps ack, visibility and rooms isolated while reusing encoded movement frames', () => {
  const a = new Authority({ room: () => ({ capacity: 8, radius: 32, create: () => ({}) }) });
  const first = Array.from({ length: 5 }, () => peer(a, 'one'));
  const second = Array.from({ length: 4 }, () => peer(a, 'two'));
  first[0]!.send({ type: 'move', seq: 1, x: 1, z: 0 });
  a.step();
  for (const room of [first, second]) {
    for (const p of room) {
      const frame = p.frames.at(-1) as Frame;
      expect(frame.ack).toBe(p === first[0] ? 1 : 0);
      const prediction = new Prediction(p.welcome!.id);
      for (const m of p.frames) if ('entities' in m) expect(prediction.apply(m)).toBe(true);
      expect([...prediction.entities.keys()]).toEqual(room.map((q) => q.welcome!.id));
    }
  }
  a.dispose();
});
it('authenticates private rooms and rotates a disconnected session only once', () => {
  const a = new Authority({ grace: 3 });
  const p = peer(a, 'private', undefined, 'roomcode', true);
  expect(peer(a, 'private').welcome).toBeUndefined();
  expect(peer(a, 'private', p.welcome!.ticket).welcome).toBeUndefined();
  a.disconnect(p.c);
  const q = peer(a, 'private', p.welcome!.ticket);
  expect(q.welcome!.id).toBe(p.welcome!.id);
  expect(q.welcome!.ticket).not.toBe(p.welcome!.ticket);
  expect(p.send({ type: 'move', seq: 1, x: 1, z: 0 })).toBe(false);
  a.disconnect(q.c);
  expect(peer(a, 'private', p.welcome!.ticket).welcome).toBeUndefined();
  for (let i = 0; i < 3; i++) a.step();
  expect(peer(a, 'private', q.welcome!.ticket).welcome).toBeUndefined();
  expect(a.roomCount).toBe(0);
});
it('limits movement by tick, rejects invalid envelopes and disconnects slow peers', () => {
  const a = new Authority(),
    p = peer(a),
    q = peer(a);
  for (const data of [
    'null',
    '{',
    ' '.repeat(2050),
    '{"v":2,"type":"leave"}',
    '{"v":1,"type":"move","seq":1,"x":1,"z":0,"score":999}',
    '{"v":1,"type":"move","seq":1,"x":1,"z":0,"id":2}',
  ])
    expect(parseClient(data)).toBeUndefined();
  const m = { type: 'move', x: 1, z: 1, seq: 1 } as const;
  expect(p.send({ ...m, x: 2 })).toBe(false);
  expect(p.send(m)).toBe(true);
  expect(p.send(m)).toBe(false);
  for (let seq = 2; seq <= 8; seq++) expect(p.send({ ...m, seq })).toBe(true);
  expect(p.send({ ...m, seq: 9 })).toBe(false);
  q.c.buffered = 200000;
  a.step();
  expect(q.c.close).toHaveBeenCalledOnce();
  const state = (p.frames.at(-1) as Frame).entities[0]!;
  expect(Math.hypot(state.x, state.z)).toBeCloseTo(0.2);
  expect(state.score).toBe(0);
  expect(a.connections).toBe(1);
});
it.each([10, 20, 30, 60])('replicates at %i Hz, removes peers and rejects missing deltas', (hz) => {
  const a = new Authority({ hz: 60, replicate: hz });
  const p = peer(a),
    q = peer(a),
    state = new Prediction(p.welcome!.id, 60);
  const initial = p.frames[1] as Frame;
  state.apply(initial);
  expect(state.input(1, 0)).toBeDefined();
  p.send({ type: 'move', seq: 1, x: 0, z: 0 });
  for (let i = 0; i < 60; i++) a.step();
  const frames = p.frames.slice(2) as Frame[];
  expect(frames).toHaveLength(hz);
  expect(state.apply(frames[1]!)).toBe(false);
  expect(state.apply(frames.at(-1)!)).toBe(true);
  expect(state.corrections).toBe(1);
  expect(state.entities.size).toBe(2);
  expect(state.apply(initial)).toBe(false);
  q.send({ type: 'leave' });
  for (let i = 0; i < 60 / hz; i++) a.step();
  state.apply(p.frames.at(-1) as Frame);
  expect(state.entities.size).toBe(1);
});
it.each([0, 25, 50, 100, 150, 200, 300])(
  'replays pending moves with %i ms simulated RTT plus ordered jitter',
  (rtt) => {
    const a = new Authority(),
      p = peer(a),
      q = peer(a),
      state = new Prediction(p.welcome!.id);
    state.apply(p.frames[1] as Frame);
    const pipe: { at: number; frame: Frame }[] = [];
    for (let i = 1; i <= 90; i++) {
      const m = state.input(1, 0)!;
      p.send({ type: 'move', ...m });
      q.send({ type: 'move', seq: i, x: 0, z: 1 });
      a.step();
      pipe.push({
        at: i + Math.ceil((rtt + (i % 3) * 12) * 0.03),
        frame: p.frames.at(-1) as Frame,
      });
      while (pipe.length && pipe[0]!.at <= i) state.apply(pipe.shift()!.frame);
    }
    for (const item of pipe) state.apply(item.frame);
    expect(state.entities.get(state.id)?.x).toBeCloseTo(18);
    expect(state.sample(q.welcome!.id, 89.5)?.z).toBeCloseTo(17.9);
    expect(state.sample(q.welcome!.id, 120)?.z).toBeCloseTo(18.4);
  },
);
it('respects room readiness, caps server rewind and isolates historical values', () => {
  const a = new Authority({
    room: () => ({ capacity: 2, historyTicks: 3, requireReady: true, create: () => ({}) }),
  });
  const p = peer(a);
  const m = { type: 'move', seq: 1, x: 1, z: 0 } as const;
  expect(p.send(m)).toBe(false);
  p.send({ type: 'ready', ready: true });
  expect(p.send(m)).toBe(true);
  a.step();
  a.step();
  const id = p.welcome!.id;
  const old = a.rewind('a', id, 1, 1)!;
  expect(old.x).toBeCloseTo(0.2);
  old.x = 77;
  expect(a.rewind('a', id, 1, 1)!.x).toBeCloseTo(0.2);
  for (const t of [NaN, -1, 3, 1.5]) expect(a.rewind('a', id, t, 5)).toBeUndefined();
  expect(a.rewind('a', id, 1, 0)).toBeUndefined();
  a.step();
  a.step();
  a.step();
  expect(a.rewind('a', id, 1, 5)).toBeUndefined();
});
it('keeps spawn and despawn symmetric around a negative grid boundary', () => {
  const a = new Authority({ room: () => ({ capacity: 64, radius: 1, create: () => ({}) }) });
  const p = peer(a);
  const q = peer(a);
  for (let i = 0; i < 32; i++) peer(a);
  const state = new Prediction(p.welcome!.id);
  state.apply(p.frames[1] as Frame);
  for (let seq = 1; seq <= 28; seq++) {
    q.send({ type: 'move', x: -1, z: 0, seq });
    a.step();
    state.apply(p.frames.at(-1) as Frame);
    if (seq === 8) expect(state.entities.has(q.welcome!.id)).toBe(true);
  }
  expect(state.entities.has(q.welcome!.id)).toBe(false);
});
