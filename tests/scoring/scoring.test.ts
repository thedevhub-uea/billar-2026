import { describe, expect, it } from 'vitest';
import type { BallState, PhysicsEvent, PhysicsState, RuleResult, RunState } from '@shared';
import { scoreShot } from '../../src/scoring';

const table: PhysicsState['table'] = {
  width: 2,
  height: 1,
  ballRadius: 0.03,
  cushions: [],
  pockets: [],
};

function ball(id: number, potted = false): BallState {
  return { id, pos: { x: 0, z: 0 }, v: { x: 0, z: 0 }, r: { x: 0, z: 0 }, sw: 0, potted };
}

function state(ids: number[], potted: number[] = []): PhysicsState {
  return {
    tick: 0,
    balls: ids.map((id) => ball(id, potted.includes(id))),
    table,
    engineVersion: 'test',
  };
}

function run(streak: RunState['streak'] = { last: null, k: 0 }): RunState {
  return {
    seed: 'score-test',
    round: 1,
    shotsLeft: 5,
    score: 0,
    target: 10000,
    coins: 0,
    streak,
    amulets: [],
    cards: [],
    rackSpecials: {},
  };
}

const legal: RuleResult = { foul: null, keepsTurn: true, ballInHand: false };

function events(...events: PhysicsEvent[]): PhysicsEvent[] {
  return [...events, { tick: 100, type: 'shot_ended' }];
}

describe('scoreShot', () => {
  it('scores one potted ball without cushions', () => {
    const result = scoreShot({
      events: events({ tick: 10, type: 'ball_potted', ball: 3, pocket: 0 }),
      before: state([0, 3]),
      after: state([0, 3], [3]),
      run: run(),
      rule: legal,
    });
    expect(result.breakdown.perBall[0]).toMatchObject({
      ball: 3,
      base: 100,
      cushions: 0,
      orderFactor: 1,
      pointsAwarded: 100,
    });
    expect(result.breakdown.total).toBe(100);
  });

  it('counts object-ball cushions up to four and ignores cue-ball rebounds', () => {
    const result = scoreShot({
      events: events(
        { tick: 1, type: 'cushion_hit', ball: 0, speed: 1 },
        ...[1, 2, 3, 4, 5].map((tick) => ({
          tick,
          type: 'cushion_hit' as const,
          ball: 7,
          speed: 1,
        })),
        { tick: 8, type: 'ball_potted', ball: 7, pocket: 0 },
      ),
      before: state([0, 7]),
      after: state([0, 7], [7]),
      run: run(),
      rule: legal,
    });
    expect(result.breakdown.perBall[0]).toMatchObject({
      base: 200,
      cushions: 4,
      pointsAwarded: 200,
    });
  });

  it('does not score balls that did not enter', () => {
    const result = scoreShot({
      events: events({ tick: 2, type: 'cushion_hit', ball: 3, speed: 1 }),
      before: state([0, 3]),
      after: state([0, 3]),
      run: run(),
      rule: legal,
    });
    expect(result.breakdown.perBall).toEqual([]);
    expect(result.breakdown.total).toBe(0);
  });

  it('uses tick order and ball id as the tie-break for the order streak', () => {
    const result = scoreShot({
      events: events(
        { tick: 10, type: 'ball_potted', ball: 4, pocket: 0 },
        { tick: 10, type: 'ball_potted', ball: 3, pocket: 1 },
        { tick: 11, type: 'ball_potted', ball: 5, pocket: 2 },
        { tick: 9, type: 'ball_potted', ball: 1, pocket: 3 },
      ),
      before: state([0, 1, 3, 4, 5]),
      after: state([0, 1, 3, 4, 5], [1, 3, 4, 5]),
      run: run(),
      rule: legal,
    });
    expect(result.breakdown.perBall.map((item) => item.ball)).toEqual([1, 3, 4, 5]);
    expect(result.breakdown.perBall.map((item) => item.orderFactor)).toEqual([1, 1, 1.2, 1.4]);
  });

  it('continues a streak across shots and resets on a broken sequence', () => {
    const result = scoreShot({
      events: events({ tick: 1, type: 'ball_potted', ball: 6, pocket: 0 }),
      before: state([0, 6]),
      after: state([0, 6], [6]),
      run: run({ last: 5, k: 2 }),
      rule: legal,
    });
    expect(result.breakdown.perBall[0]?.orderFactor).toBeCloseTo(1.6);
    expect(result.streak).toEqual({ last: 6, k: 3 });

    const broken = scoreShot({
      events: events({ tick: 1, type: 'ball_potted', ball: 9, pocket: 0 }),
      before: state([0, 9]),
      after: state([0, 9], [9]),
      run: run({ last: 5, k: 2 }),
      rule: legal,
    });
    expect(broken.breakdown.perBall[0]?.orderFactor).toBe(1);
    expect(broken.streak).toEqual({ last: 9, k: 0 });
  });

  it('preserves a streak on a miss and resets it on a foul', () => {
    const common = {
      events: events(),
      before: state([0, 3]),
      after: state([0, 3]),
      run: run({ last: 4, k: 3 }),
    };
    expect(scoreShot({ ...common, rule: legal }).streak).toEqual({ last: 4, k: 3 });
    expect(
      scoreShot({ ...common, rule: { ...legal, foul: 'scratch', ballInHand: true } }).streak,
    ).toEqual({ last: null, k: 0 });
  });

  it('applies the N multiplier for multiple balls', () => {
    const result = scoreShot({
      events: events(
        { tick: 1, type: 'ball_potted', ball: 1, pocket: 0 },
        { tick: 2, type: 'ball_potted', ball: 2, pocket: 1 },
      ),
      before: state([0, 1, 2]),
      after: state([0, 1, 2], [1, 2]),
      run: run(),
      rule: legal,
    });
    expect(result.breakdown.simultaneous).toBe(2);
    expect(result.breakdown.total).toBe(440);
  });

  it('applies Chaos Clear ×3 only when at least three remaining object balls all enter', () => {
    const before = state([0, 1, 2, 3]);
    const after = state([0, 1, 2, 3], [1, 2, 3]);
    const potted = events(
      { tick: 1, type: 'ball_potted', ball: 1, pocket: 0 },
      { tick: 2, type: 'ball_potted', ball: 2, pocket: 1 },
      { tick: 3, type: 'ball_potted', ball: 3, pocket: 2 },
    );
    const result = scoreShot({ events: potted, before, after, run: run(), rule: legal });
    expect(result.breakdown.chaosClear).toBe(true);
    expect(result.breakdown.total).toBe(3240);

    const two = scoreShot({
      events: potted.slice(0, 3),
      before: state([0, 1, 2]),
      after: state([0, 1, 2], [1, 2]),
      run: run(),
      rule: legal,
    });
    expect(two.breakdown.chaosClear).toBe(false);
  });

  it('gives zero points for a Run foul while preserving pot and band facts', () => {
    const result = scoreShot({
      events: events(
        { tick: 1, type: 'cushion_hit', ball: 2, speed: 1 },
        { tick: 2, type: 'ball_potted', ball: 2, pocket: 0 },
      ),
      before: state([0, 2]),
      after: state([0, 2], [2]),
      run: run({ last: 1, k: 1 }),
      rule: { ...legal, foul: 'scratch', ballInHand: true },
    });
    expect(result.breakdown.perBall[0]).toMatchObject({
      ball: 2,
      cushions: 1,
      base: 125,
      orderFactor: 1,
      factorApplied: false,
      pointsAwarded: 0,
    });
    expect(result.breakdown.total).toBe(0);
    expect(result.breakdown.streak.after).toEqual({ last: null, k: 0 });
  });

  it('returns future multiplier fields empty and without effect', () => {
    const result = scoreShot({
      events: events({ tick: 1, type: 'ball_potted', ball: 1, pocket: 0 }),
      before: state([0, 1]),
      after: state([0, 1], [1]),
      run: run(),
      rule: legal,
    });
    expect(result.breakdown.multipliers).toEqual({ cards: [], amulets: [], specialBalls: [] });
    expect(result.breakdown.total).toBe(100);
  });
});

it('ignores duplicate pots and cushions after the pot, including later events in one tick', () => {
  const score = scoreShot({
    before: state([0, 2]),
    after: state([0, 2], [2]),
    run: run(),
    rule: legal,
    events: events(
      { tick: 2, type: 'ball_potted', ball: 2, pocket: 1 },
      { tick: 2, type: 'cushion_hit', ball: 2, speed: 1 },
      { tick: 3, type: 'ball_potted', ball: 2, pocket: 0 },
      { tick: 4, type: 'cushion_hit', ball: 2, speed: 1 },
    ),
  });
  expect(score.breakdown.total).toBe(100);
});
