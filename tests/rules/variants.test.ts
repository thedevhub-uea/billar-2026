import { it, expect } from 'vitest';
import type { PhysicsEvent } from '@shared';
import { gamePhysics as physics } from '../../src/adapters/ignite/game-physics';
import { createGameRules, emptyEightBallRulesState } from '../../src/rules';
import type { RuleInput } from '../../src/rules';
const rules = createGameRules('loss');
const hit = (a: number, b = 0, tick = 1): PhysicsEvent => ({
  type: 'ball_collision',
  a,
  b,
  tick,
  speed: 1,
});
const pot = (ball: number): PhysicsEvent => ({ type: 'ball_potted', ball, tick: 4, pocket: 1 });
const rail: PhysicsEvent = { type: 'cushion_hit', ball: 0, tick: 2, speed: 1 };
const base: RuleInput = {
  variant: 'nine',
  mode: 'duel',
  shooter: 'cpu',
  state: emptyEightBallRulesState(),
  before: physics.createRack('9', 'duel', 'nine'),
  after: physics.createRack('9', 'duel', 'nine'),
  isBreak: false,
  events: [],
};
const result = (events: PhysicsEvent[], extra: Partial<RuleInput> = {}) =>
  rules.evaluate({ ...base, events, ...extra }).result;
it('enforces rotation, combinations, simultaneous contacts and break wins', () => {
  expect(result([])).toMatchObject({ foul: 'no_contact', ballInHand: true });
  expect(result([hit(1)])).toMatchObject({ foul: 'no_cushion_after_contact' });
  expect(result([hit(1), rail])).toMatchObject({ foul: null, keepsTurn: false });
  expect(result([hit(1), pot(7)])).toMatchObject({ foul: null, keepsTurn: true });
  expect(result([hit(1), pot(9)], { isBreak: true }).winner).toBe('cpu');
  expect(result([hit(0, 1), pot(9), pot(0)])).toMatchObject({ winner: 'player', foul: 'scratch' });
  for (const events of [
    [hit(1), hit(2)],
    [hit(2), hit(1)],
  ]) {
    expect(result([...events, pot(9)])).toMatchObject({
      winner: 'player',
      foul: 'wrong_ball_first',
    });
  }
  const after = structuredClone(base.before);
  after.balls.find((b) => b.id === 9)!.potted = true;
  expect(result([hit(1)], { after })).toMatchObject({ winner: 'player', foul: 'ball_off_table' });
  after.balls.find((b) => b.id === 1)!.potted = true;
  expect(rules.getLegalTargets({ ...base, table: after })).toEqual([2]);
  expect(result([hit(0, 2), rail], { before: after, after }).foul).toBeNull();
});
it('resolves D-15 in the playable policy and ends on any illegal eight', () => {
  expect(result([hit(1), pot(8)], { variant: 'eight', isBreak: true }).winner).toBe('player');
  const before = structuredClone(base.before);
  before.balls.forEach((b) => (b.potted = b.id > 0 && b.id < 8));
  expect(
    result([hit(9), pot(8)], {
      variant: 'eight',
      before,
      after: before,
      state: { groups: { cpu: 'solids', player: 'stripes' } },
    }).winner,
  ).toBe('player');
});
it('builds seeded, separated, regulation shapes independently of mode', () => {
  for (const variant of ['eight', 'nine'] as const)
    for (let i = 0; i < 20; i++) {
      const rack = physics.createRack(String(i), 'duel', variant);
      expect(rack).toEqual(physics.createRack(String(i), 'run', variant));
      const ids = rack.balls.map((b) => b.id);
      expect(new Set(ids).size).toBe(variant === 'eight' ? 16 : 10);
      expect(ids[5]).toBe(variant === 'eight' ? 8 : 9);
      if (variant === 'eight') {
        expect(ids[11]).toBeLessThan(8);
        expect(ids[15]).toBeGreaterThan(8);
      } else expect(ids[1]).toBe(1);
      for (const a of rack.balls)
        for (const b of rack.balls)
          if (a !== b)
            expect(Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)).toBeGreaterThanOrEqual(
              2 * rack.table.ballRadius,
            );
    }
  expect(() => physics.placeCueBall(base.before, { x: 0, z: 0 }, true)).toThrow();
  expect(() => physics.placeCueBall(base.before, { x: -0.635, z: 0 }, true)).not.toThrow();
});
