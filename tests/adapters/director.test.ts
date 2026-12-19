import { afterEach, test, expect } from 'vitest';
import { GameEngine, type Playback } from '../../src/engine/game-engine';
import {
  gamePhysics as physics,
  gameWorld,
  loadTable,
} from '../../src/adapters/ignite/game-physics';
import { Baskets } from '../../src/adapters/ignite/baskets';
import { playbackRate, sequence } from '../../src/adapters/ignite/director';
import { createGameRules } from '../../src/rules';
import { progression } from '../../src/run';
import { scoreShot } from '../../src/scoring';
import { createCpuPort } from '../../src/ai';
import { normalize, settings } from '../../src/ui/settings';
import { rewardFor } from '../../src/ui/presentation';
import { engineSnapshotSchema } from '../../src/storage/save-schema';

const game = () =>
  new GameEngine({
    ports: {
      physics,
      rules: createGameRules('loss'),
      run: progression,
      scoring: { score: scoreShot },
      cpu: createCpuPort(),
    },
  });
afterEach(() => {
  Object.assign(settings, normalize({}));
});
function triple(scratch = false) {
  const engine = game();
  engine.startRun('club');
  engine.beginRound();
  const g = engine.snapshot()!;
  g.phase = 'aiming';
  g.ballInHand = false;
  g.isBreak = false;
  const theta = scratch ? 0.176 : 0.18;
  const z = -0.658 + Math.tan(theta) * 1.293;
  for (const b of g.physics.balls) {
    const id = b.id;
    b.potted = id > 3;
    if (!b.potted)
      b.pos = {
        x: id < 2 ? 0 : (id === 2 ? 1 : -1) * Math.cos(theta) * 0.05735,
        z: !id ? 0.125 : id === 1 ? z : z - Math.sin(theta) * 0.05735,
      };
  }
  engine.restore(g);
  engine.startCharging();
  engine.shoot({ angle: -Math.PI / 2, power: 0.85, spin: { x: 0, y: 0 } });
  return engine;
}
test('real three-pot timeline anticipates, groups close drops, respects preferences and can be cancelled', () => {
  const pb = triple().currentPlayback!;
  const d = sequence(pb, -1, 1);
  expect(d.sample(30)?.data.kind).toBe('combo');
  expect(d.sample(194)?.data.ball).toBe(3);
  expect(playbackRate(d.sample(36))).toBeLessThan(1);
  settings.slow = false;
  expect(playbackRate(d.sample(36))).toBe(1);
  d.cancel();
  expect(d.sample(36)).toBeUndefined();
  const cpu: Playback = { ...pb, shooter: 'cpu' };
  expect(sequence(cpu, -1, 1).sample(36)).toBeUndefined();
  settings.cpuCinema = true;
  expect(sequence(cpu, -1, 1).sample(36)).toBeDefined();
  settings.reduce = true;
  expect(sequence(pb, -1, 1).sample(36)).toBeUndefined();
});
test('real playback, skip and cancellation yield identical canonical state and exactly one award', () => {
  const play = (style: string) => {
    const engine = triple();
    const pb = engine.currentPlayback!;
    settings.cinema = style !== 'off';
    const director = sequence(pb, -1, 0);
    let clears = 0,
      pots = 0;
    engine.bus.on('chaos_clear', () => clears++);
    engine.bus.on('ball_potted', () => pots++);
    while (engine.currentPlayback) {
      const tick = engine.currentPlayback.tick;
      if (style === 'cancel' && tick > 30) director.cancel();
      if (style === 'skip') {
        engine.skipPlayback();
        break;
      }
      engine.setTimeScale(playbackRate(director.sample(tick)));
      engine.update(1 / 60);
    }
    const saved = engineSnapshotSchema.parse(engine.snapshot());
    engine.restore(saved);
    expect(rewardFor(saved)).toBe('clear');
    expect([pots, clears, saved.run?.score, saved.sides.player.bestCombo]).toEqual([3, 1, 3600, 3]);
    return saved;
  };
  const baseline = play('off');
  for (const mode of ['on', 'skip', 'cancel']) expect(play(mode)).toEqual(baseline);
});
test('late scratch suppresses three honest physical drops and every success cue', () => {
  const engine = triple(true);
  engine.skipPlayback();
  const g = engine.snapshot()!;
  expect(g.last?.pots).toHaveLength(3);
  expect(g.last?.foul).toBe('scratch');
  expect(g.run?.score).toBe(0);
  expect(rewardFor(g)).toBe('foul');
});
test('physical baskets collide, settle and remain independent of live state', () => {
  const pb = triple().currentPlayback!;
  const before = structuredClone(pb.before);
  const replay = gameWorld();
  loadTable(replay, pb.before, pb.shot);
  let net = 0;
  const bags = new Baskets(3, (e) => {
    if (e.kind === 'net') net++;
  });
  for (let i = 0; i < 600; i++) {
    replay.advance(1 / 120);
    bags.step(replay, 1 / 120);
  }
  expect(net).toBeGreaterThan(0);
  expect(bags.world.live).toHaveLength(3);
  expect(bags.world.live.every((b) => b.p.y < 0 && Number.isFinite(b.p.y))).toBe(true);
  expect(pb.before).toEqual(before);
  bags.clear();
  expect(bags.world.live).toHaveLength(0);
});
test('restoring an overflowing pocket retains five, excludes the cue and does not invent old locations', () => {
  const g = physics.createRack('many', 'run', 'eight');
  for (const b of g.balls) {
    b.potted = true;
    b.pos = { x: 0, z: b.id === 15 ? 0 : -0.678 };
  }
  const bags = new Baskets(1);
  bags.reconcile(g);
  const ids = bags.world.live.map((b) => b.id);
  expect(ids).toEqual(
    g.balls
      .filter((b) => b.id > 0 && b.id !== 15)
      .slice(-5)
      .map((b) => b.id)
      .sort((a, b) => a - b),
  );
  bags.reconcile(g);
  expect(bags.world.live.map((b) => b.id)).toEqual(ids);
});
test('blocked, old or corrupt settings use safe defaults and independent clamped values', () => {
  expect(normalize(null, true)).toMatchObject({
    cinema: true,
    cpuCinema: false,
    reduce: true,
    level: 3,
  });
  expect(
    normalize({ music: -1, scale: Infinity, uiScale: 220, cinema: 'no', fps: 77 }),
  ).toMatchObject({ music: 0, scale: 100, uiScale: 120, cinema: true, fps: 0 });
});
