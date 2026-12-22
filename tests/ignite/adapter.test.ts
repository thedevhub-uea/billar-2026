import { PHYSICS_TICK_RATE } from '@shared';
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
/** An ordinary shot of a long campaign search: the cue ball jumps and stops on the cushion wood. */
const perched = () => {
  const state = physics.createRack('club', 'duel');
  const at: Record<number, [number, number]> = {
    0: [-0.496, 0.3],
    1: [-1.109, 0.223],
    2: [0.561, 0.153],
    3: [0.837, -0.437],
    4: [-0.884, 0.459],
    6: [0.055, 0.17],
    9: [0.147, 0.466],
  };
  for (const b of state.balls) {
    const [x, z] = at[b.id] ?? [0, 0];
    b.pos = { x, z };
    b.potted = !at[b.id];
  }
  return {
    state,
    shot: { angle: -2.2187276, power: 0.713965, spin: { x: 0.21, y: 0.2 } },
  };
};
test('ends a shot when a ball comes to rest on the wood and takes it off the table', () => {
  const { state, shot } = perched();
  const { events, finalState } = physics.simulate(state, shot);
  expect(events.at(-1)).toEqual({ type: 'shot_ended', tick: expect.any(Number) });
  expect(events.at(-1)!.tick).toBeLessThan(PHYSICS_TICK_RATE * 5);
  // It never reached a pocket, so the rules see the same as for a ball on the floor.
  expect(events).not.toContainEqual(expect.objectContaining({ type: 'ball_potted', ball: 0 }));
  const cue = finalState.balls[0]!;
  expect(cue.potted).toBe(true);
  expect(Math.abs(cue.pos.x)).toBeGreaterThan(finalState.table.width / 2);
  const pots = events.flatMap((e) => (e.type === 'ball_potted' ? [e.ball] : []));
  const left = state.balls.filter((b) => !b.potted && b.id && !pots.includes(b.id));
  for (const b of left) expect(finalState.balls.find((x) => x.id === b.id)!.potted).toBe(false);
});
