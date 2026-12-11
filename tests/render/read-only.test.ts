/**
 * "Graphics never write the physics state": the state is deep-frozen and the graphics code
 * runs over it. Any write would throw (ES modules run in strict mode).
 */
import { describe, expect, it } from 'vitest';
import { GameEngine } from '../../src/engine/game-engine';
import { createMockPorts } from '../../src/engine/mocks';
import type { GameView, ShotSink, TimeScaleSink } from '../../src/render/contracts';
import { FrameSource } from '../../src/render/frame-source';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    if (ArrayBuffer.isView(value)) return value; // typed arrays cannot be frozen
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key]);
  }
  return value;
}

function engineInAiming() {
  const engine = new GameEngine({
    ports: createMockPorts({ cpuDelayMs: 0 }),
    createSeed: () => 's',
  });
  engine.startRun();
  engine.beginRound();
  return engine;
}

describe('graphics read-only contract', () => {
  it('GameEngine satisfies the read-only views without changes', () => {
    const engine = engineInAiming();
    const view: GameView = engine;
    const sink: ShotSink = engine;
    const time: TimeScaleSink = engine;
    expect(view.phase).toBe('aiming');
    expect(typeof sink.shoot).toBe('function');
    expect(time.speed).toBe(1);
  });

  it('FrameSource copies positions and never writes the frozen table', () => {
    const engine = engineInAiming();
    const table = engine.table;
    if (!table) throw new Error('no table');
    const before = structuredClone(table);
    deepFreeze(table);

    const source = new FrameSource(engine);
    const frame = source.read();
    expect(frame?.balls).toHaveLength(table.balls.length);
    expect(frame?.balls[0]).not.toBe(table.balls[0]);
    // Changing the copy must not reach physics.
    const pose = frame?.balls[0] as { x: number };
    pose.x = 123;
    expect(table.balls[0]?.pos.x).not.toBe(123);
    expect(table).toEqual(before);
  });

  it('FrameSource reads a frozen playback without writing it', () => {
    const engine = engineInAiming();
    engine.startCharging();
    engine.shoot({ angle: 0, power: 0.8, spin: { x: 0, y: 0 } });
    const playback = engine.currentPlayback;
    if (!playback) throw new Error('no playback');
    deepFreeze(playback.before);
    deepFreeze(playback.result);
    const source = new FrameSource(engine);
    for (let i = 0; i < 20; i++) {
      engine.update(1 / 60);
      source.read();
    }
    expect(source.current?.moving).toBe(true);
  });
});
