import { it, expect } from 'vitest';
import { plan, progression, reward } from '../../src/run';
import { gamePhysics } from '../../src/adapters/ignite/game-physics';
import { scoreShot } from '../../src/scoring';
const initial = progression.createRun('test');
const table = gamePhysics.createRack('test', 'run');
const legal = { foul: null, keepsTurn: true, ballInHand: false };
it('implements all four acts without inventing boss duels', () => {
  expect(initial).toEqual(progression.createRun('test'));
  const plans = Array.from({ length: 20 }, (_, i) => plan(i + 1));
  expect(plans.map((p) => p.target)).toEqual([
    300,
    450,
    600,
    800,
    1000,
    1400,
    1900,
    2500,
    3200,
    null,
    5500,
    7000,
    9000,
    11500,
    14000,
    18000,
    23000,
    29000,
    36000,
    null,
  ]);
  for (const [i, p] of plans.entries()) {
    const american = i < 5 || (i >= 10 && i < 15);
    expect(p.variant).toBe(american ? 'eight' : 'nine');
    expect(p.shots).toBe(american ? 8 : 6);
    expect(p.boss).toBe((i + 1) % 5 === 0);
  }
  expect(() => progression.startNextRound({ ...initial, round: 4 })).toThrow();
  expect(progression.startNextRound({ ...initial, round: 4, coins: 7 }, true)).toMatchObject({
    round: 6,
    target: 1400,
    shotsLeft: 6,
    coins: 7,
  });
  expect(() => progression.startNextRound({ ...initial, round: 19 }, true)).toThrow();
});
it('wins on the final shot or clear, loses on exhaustion, pays capped interest on prior balance', () => {
  const score = scoreShot({ events: [], before: table, after: table, rule: legal, run: initial });
  const spent = progression.applyShot({ ...initial, shotsLeft: 1 }, score, legal);
  expect(progression.roundStatus(spent, table, score.breakdown)).toBe('lost');
  expect(progression.roundStatus({ ...spent, score: 300 }, table)).toBe('won');
  expect(progression.roundStatus(spent, table, { ...score.breakdown, chaosClear: true })).toBe(
    'won',
  );
  for (const [coins, delta] of [
    [0, 5],
    [4, 5],
    [5, 6],
    [24, 9],
    [25, 10],
    [100, 10],
  ] as const) {
    const run = { ...initial, shotsLeft: 2, coins };
    expect(reward(run)).toBe(delta);
    expect(progression.grantRoundReward(run).coins).toBe(coins + delta);
  }
  expect(initial.shotsLeft).toBe(8);
});
