import { expect, test } from 'vitest';
import {
  gamePhysics as physics,
  gameWorld,
  loadTable,
} from '../../src/adapters/ignite/game-physics';
const shot = { angle: 0, power: 0.8, spin: { x: 0, y: 0 } };
test('replays a break deterministically without mutating a save', () => {
  const rack = physics.createRack('club', 'duel');
  const before = structuredClone(rack);
  const result = physics.simulate(rack, shot);
  expect(result.events.some((e) => e.type === 'ball_collision')).toBe(true);
  expect(physics.simulate(rack, shot)).toEqual(result);
  expect(rack).toEqual(before);
  expect(result.events.at(-1)?.type).toBe('shot_ended');
}, 15000);
test('maps the lower side pocket and keeps playback ticks relative', () => {
  const state = physics.createRack('club', 'duel');
  state.tick = 3000;
  state.balls = state.balls.slice(0, 1);
  state.balls[0]!.pos = { x: 0, z: 0.35 };
  const r = physics.simulate(state, { ...shot, angle: Math.PI / 2, power: 0.25 });
  expect(r.events).toContainEqual(
    expect.objectContaining({ type: 'ball_potted', ball: 0, pocket: 4 }),
  );
  expect(r.finalState.tick).toBe(3000 + r.events.at(-1)!.tick);
});
test('keeps special IDs and maps side spin into a rotating 3D ball', () => {
  const rack = physics.createRack('club', 'run');
  rack.balls[1]!.special = 'test';
  const w = gameWorld();
  loadTable(w, rack, { ...shot, spin: { x: 0.5, y: -0.25 } });
  w.advance(0.23);
  expect(Math.abs(w.balls[0]!.w.y)).toBeGreaterThan(1);
  expect(physics.simulate(rack, shot).finalState.balls[1]!.special).toBe('test');
});
