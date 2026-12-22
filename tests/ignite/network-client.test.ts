import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Session } from '../../src/ignite/sdk/network';

class Socket {
  static all: Socket[] = [];
  readyState = 0;
  bufferedAmount = 0;
  sent: Record<string, unknown>[] = [];
  onopen?: () => void;
  onclose?: () => void;
  onmessage?: (event: { data: unknown }) => void;
  constructor(readonly url: string) {
    Socket.all.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.onclose?.();
  }
  receive(data: unknown) {
    this.onmessage?.({ data: typeof data === 'string' ? data : JSON.stringify(data) });
  }
}
const last = () => Socket.all.at(-1)!;
const url = 'ws://127.0.0.1:4000/sync';
const welcome = {
  v: 1,
  type: 'welcome',
  room: 'abcdef123456',
  ticket: '00000000-0000-4000-8000-000000000000',
  seat: 0,
  id: 1,
  hz: 30,
  tick: 0,
};
beforeEach(() => {
  Socket.all = [];
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', Socket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('network client', () => {
  it('only accepts secure or loopback addresses without embedded credentials', () => {
    for (const bad of [
      'ws://game.example/sync',
      'wss://user:pass@game.example/',
      'https://a.example',
    ])
      expect(() => new Session(bad, { room: 'r' }), bad).toThrow();
    for (const good of ['wss://game.example/sync', 'ws://localhost:1/', 'ws://[::1]:1/'])
      expect(new Session(good, { room: 'r' }).status, good).toBe('idle');
  });
  it('announces its room once and resumes with the ticket it received', () => {
    const session = vi.fn();
    const net = new Session(url, { room: 'abcdef123456', secret: 's'.repeat(43), session });
    net.connect();
    net.connect();
    expect(Socket.all).toHaveLength(1);
    last().open();
    expect(last().sent[0]).toMatchObject({ type: 'hello', secret: 's'.repeat(43) });
    last().receive(welcome);
    expect(net.status).toBe('online');
    expect(session).toHaveBeenCalledWith(welcome.room, welcome.ticket);
    last().close();
    expect(net.status).toBe('retry');
    vi.advanceTimersByTime(200);
    last().open();
    // The room secret must not travel again when a ticket already identifies the seat.
    expect(last().sent[0]).toMatchObject({ type: 'hello', ticket: welcome.ticket });
    expect(last().sent[0]).not.toHaveProperty('secret');
    net.dispose();
  });
  it('stops after six failed attempts and never reconnects once disposed', () => {
    const net = new Session(url, { room: 'r' });
    net.connect();
    for (let i = 0; i < 6; i++) {
      last().close();
      vi.advanceTimersByTime(4000);
    }
    last().close();
    vi.advanceTimersByTime(60000);
    expect(net.status).toBe('offline');
    expect(Socket.all).toHaveLength(7);
    const other = new Session(url, { room: 'r' });
    other.connect();
    last().close();
    other.dispose();
    vi.advanceTimersByTime(60000);
    expect(Socket.all).toHaveLength(8);
  });
  it('closes a silent link and ends on malformed or fatal messages', () => {
    const net = new Session(url, { room: 'r' });
    net.connect();
    last().open();
    vi.advanceTimersByTime(9001);
    expect(last().readyState).toBe(3);
    expect(net.status).toBe('retry');
    net.dispose();
    for (const data of ['{', '{"v":9,"type":"welcome"}', '[]']) {
      const broken = new Session(url, { room: 'r' });
      broken.connect();
      last().open();
      last().receive(data);
      expect(broken.status, data).toBe('closed');
      expect(last().readyState).toBe(3);
    }
    const error = vi.fn();
    const ended = new Session(url, { room: 'r', error });
    ended.connect();
    last().open();
    last().receive({ v: 1, type: 'error', code: 'expired' });
    expect(error).toHaveBeenCalledWith('expired');
    expect(ended.status).toBe('closed');
  });
  it('refuses actions before a snapshot and drops a link that cannot keep up', () => {
    const net = new Session(url, { room: 'r' });
    expect(net.ready()).toBe(false);
    net.connect();
    last().open();
    last().receive(welcome);
    expect(net.status).toBe('online');
    expect(net.action({ jump: true })).toBe(false);
    expect(last().sent).toHaveLength(1);
    expect(net.ready()).toBe(true);
    last().bufferedAmount = 32769;
    expect(net.ready()).toBe(false);
    expect(last().readyState).toBe(3);
    net.dispose();
  });
});
