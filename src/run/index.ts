import type { RunState } from '@shared';
import type { RunPort } from '../engine/ports';
import type { Variant } from '../rules/types';

// Null means a boss duel, never an automatic zero-point win.
const targets = [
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
];
export function plan(round: number) {
  const target = targets[round - 1];
  if (target === undefined) throw new RangeError('Outside the twenty-round run');
  const act = Math.ceil(round / 5);
  const variant: Variant = act % 2 ? 'eight' : 'nine';
  return { round, act, variant, shots: variant === 'eight' ? 8 : 6, target, boss: round % 5 === 0 };
}
export function reward(run: RunState) {
  return 3 + run.shotsLeft + Math.min(5, Math.floor(run.coins / 5));
}
function prepare(round: number) {
  const { shots, target, boss } = plan(round);
  if (boss || target === null) throw new Error('Boss encounter unavailable');
  return { round, target, score: 0, shotsLeft: shots, streak: { last: null, k: 0 } };
}
export const progression: RunPort = {
  variant: (round) => plan(round).variant,
  createRun: (seed) => ({
    seed,
    ...prepare(1),
    coins: 0,
    amulets: [],
    cards: [],
    rackSpecials: {},
  }),
  applyShot(run, score) {
    if (run.shotsLeft <= 0) throw new Error('No shots remaining');
    return {
      ...run,
      shotsLeft: run.shotsLeft - 1,
      score: run.score + score.breakdown.total,
      streak: { ...score.streak },
    };
  },
  roundStatus(run, _table, breakdown) {
    if (breakdown?.chaosClear || run.score >= run.target) return 'won';
    return run.shotsLeft > 0 ? 'playing' : 'lost';
  },
  grantRoundReward: (run) => ({ ...run, coins: run.coins + reward(run) }),
  startNextRound(run, practice = false) {
    const next = plan(run.round + 1);
    // Practice is explicit. Never award coins or credit for a skipped encounter.
    return { ...run, ...prepare(next.round + (practice && next.boss ? 1 : 0)) };
  },
};
