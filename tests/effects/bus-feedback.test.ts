import { describe, expect, it } from 'vitest';
import type { ScoreBreakdown } from '@shared';
import { ALMOST_TICKS, BusFeedback, ballPoints } from '../../src/effects/bus-feedback';

const breakdown = (balls: number[], chaosClear = false): ScoreBreakdown => ({
  perBall: balls.map((ball) => ({ ball, base: 100, cushions: 0, orderFactor: 1 })),
  simultaneous: Math.max(1, balls.length),
  abilityMultipliers: [],
  chaosClear,
  total: 0,
});

describe('ballPoints', () => {
  it('applies cushions and the order factor', () => {
    expect(ballPoints({ ball: 3, base: 100, cushions: 2, orderFactor: 1.2 })).toBe(180);
    expect(ballPoints({ ball: 3, base: 13, cushions: 0, orderFactor: 1 })).toBe(13);
  });
});

describe('BusFeedback', () => {
  it('rings each pocket in order and ignores the cue ball', () => {
    const m = new BusFeedback();
    m.shotStarted();
    expect(m.potted({ tick: 10, ball: 4, pocket: 1 })).toEqual([
      { type: 'pocket', ball: 4, pocket: 1, step: 0 },
    ]);
    expect(m.potted({ tick: 12, ball: 0, pocket: 3 })).toEqual([]);
    expect(m.potted({ tick: 20, ball: 6, pocket: 5 })).toEqual([
      { type: 'pocket', ball: 6, pocket: 5, step: 1 },
    ]);
  });

  it('puts each score at the pocket its ball fell into', () => {
    const m = new BusFeedback();
    m.shotStarted();
    m.potted({ tick: 10, ball: 4, pocket: 1 });
    m.potted({ tick: 20, ball: 6, pocket: 5 });
    expect(m.score(breakdown([4, 6]))).toEqual([
      { type: 'score', ball: 4, pocket: 1, step: 0, points: 100, multiplier: 1 },
      { type: 'score', ball: 6, pocket: 5, step: 1, points: 100, multiplier: 2 },
    ]);
  });

  it('shows no multiplier for a single ball', () => {
    const m = new BusFeedback();
    m.shotStarted();
    m.potted({ tick: 10, ball: 4, pocket: 1 });
    expect(m.score(breakdown([4]))[0]).toMatchObject({ multiplier: 1 });
  });

  it('turns a lip touch into "almost" only if the ball does not drop', () => {
    const m = new BusFeedback();
    m.shotStarted();
    m.rattle({ tick: 100, ball: 2, pocket: 0 });
    m.rattle({ tick: 101, ball: 2, pocket: 0 });
    expect(m.tick(100 + ALMOST_TICKS - 1)).toEqual([]);
    expect(m.tick(100 + ALMOST_TICKS)).toEqual([{ type: 'almost', ball: 2, pocket: 0 }]);

    m.rattle({ tick: 300, ball: 5, pocket: 4 });
    m.potted({ tick: 310, ball: 5, pocket: 4 });
    expect(m.shotEnded()).toEqual([]);
  });

  it('flushes pending lips when the shot ends', () => {
    const m = new BusFeedback();
    m.shotStarted();
    m.rattle({ tick: 5, ball: 7, pocket: 2 });
    expect(m.shotEnded()).toEqual([{ type: 'almost', ball: 7, pocket: 2 }]);
  });

  it('celebrates a cleared table unless it was a Chaos Clear', () => {
    const m = new BusFeedback();
    m.shotStarted();
    m.potted({ tick: 1, ball: 1, pocket: 0 });
    m.tableCleared();
    expect(m.score(breakdown([1])).at(-1)).toEqual({ type: 'cleared' });

    m.shotStarted();
    m.potted({ tick: 1, ball: 1, pocket: 0 });
    m.tableCleared();
    expect(m.score(breakdown([1], true)).some((f) => f.type === 'cleared')).toBe(false);
    expect(m.chaosClear()).toEqual([{ type: 'chaos' }]);
  });

  it('passes combos of two or more and fouls through', () => {
    const m = new BusFeedback();
    expect(m.combo(1)).toEqual([]);
    expect(m.combo(3)).toEqual([{ type: 'combo', n: 3 }]);
    expect(m.foul('scratch')).toEqual([{ type: 'foul', foul: 'scratch' }]);
  });
});
