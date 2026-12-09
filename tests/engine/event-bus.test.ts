import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../src/engine/event-bus';

interface TestEvents {
  hit: { n: number };
  done: Record<string, never>;
}

describe('EventBus', () => {
  it('delivers payloads to listeners of that event only', () => {
    const bus = new EventBus<TestEvents>();
    const hit = vi.fn();
    const done = vi.fn();
    bus.on('hit', hit);
    bus.on('done', done);
    bus.emit('hit', { n: 3 });
    expect(hit).toHaveBeenCalledWith({ n: 3 });
    expect(done).not.toHaveBeenCalled();
  });

  it('unsubscribes with the returned function', () => {
    const bus = new EventBus<TestEvents>();
    const hit = vi.fn();
    const off = bus.on('hit', hit);
    off();
    bus.emit('hit', { n: 1 });
    expect(hit).not.toHaveBeenCalled();
    expect(bus.listenerCount('hit')).toBe(0);
  });

  it('once() fires a single time', () => {
    const bus = new EventBus<TestEvents>();
    const hit = vi.fn();
    bus.once('hit', hit);
    bus.emit('hit', { n: 1 });
    bus.emit('hit', { n: 2 });
    expect(hit).toHaveBeenCalledTimes(1);
  });

  it('a throwing listener does not stop the others', () => {
    const onError = vi.fn();
    const bus = new EventBus<TestEvents>(onError);
    const second = vi.fn();
    bus.on('hit', () => {
      throw new Error('boom');
    });
    bus.on('hit', second);
    bus.emit('hit', { n: 1 });
    expect(second).toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'hit');
  });

  it('onAny receives every event', () => {
    const bus = new EventBus<TestEvents>();
    const any = vi.fn();
    bus.onAny(any);
    bus.emit('hit', { n: 1 });
    bus.emit('done', {});
    expect(any.mock.calls.map((c) => c[0])).toEqual(['hit', 'done']);
  });
});
