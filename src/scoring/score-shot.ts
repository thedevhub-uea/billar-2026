import type { BallId, PhysicsEvent, Streak } from '@shared';
import type { ScoreInput } from '../engine/ports';
import type { DetailedScoreBreakdown, ScoredBall } from './types';

function pottedBalls(events: PhysicsEvent[]): { ball: BallId; tick: number }[] {
  const firstPot = new Map<BallId, number>();
  for (const event of events) {
    if (event.type !== 'ball_potted' || event.ball === 0) continue;
    const previous = firstPot.get(event.ball);
    if (previous === undefined || event.tick < previous) firstPot.set(event.ball, event.tick);
  }
  return [...firstPot]
    .map(([ball, tick]) => ({ ball, tick }))
    .sort((a, b) => a.tick - b.tick || a.ball - b.ball);
}

function streakAfter(
  before: Streak,
  balls: { ball: BallId; tick: number }[],
): { streak: Streak; factors: Map<BallId, number>; continuations: number } {
  let last = before.last;
  let k = before.k;
  let continuations = 0;
  const factors = new Map<BallId, number>();
  for (const { ball } of balls) {
    if (last !== null && ball === last + 1) {
      k++;
      continuations++;
    } else {
      k = 0;
    }
    factors.set(ball, 1 + 0.2 * k);
    last = ball;
  }
  return { streak: { last, k }, factors, continuations };
}

function countCushions(events: PhysicsEvent[], ball: BallId, potTick: number): number {
  let count = 0,
    ended = false;
  for (const event of events) {
    if (event.type === 'ball_potted' && event.ball === ball && event.tick === potTick) ended = true;
    if (
      event.type === 'cushion_hit' &&
      event.ball === ball &&
      (event.tick < potTick || (event.tick === potTick && !ended))
    )
      count++;
  }
  return Math.min(count, 4);
}

export function scoreShot(input: ScoreInput): {
  breakdown: DetailedScoreBreakdown;
  streak: Streak;
} {
  const balls = pottedBalls(input.events);
  const foul = input.rule.foul !== null;
  const oldStreak = input.run.streak;
  const next = foul
    ? { streak: { last: null, k: 0 }, factors: new Map<BallId, number>(), continuations: 0 }
    : streakAfter(oldStreak, balls);
  const perBall: ScoredBall[] = balls.map(({ ball, tick }) => {
    const cushions = countCushions(input.events, ball, tick);
    const basePoints = 100 + 25 * cushions;
    const factor = foul ? 1 : (next.factors.get(ball) ?? 1);
    return {
      ball,
      base: basePoints,
      basePoints,
      cushions,
      orderFactor: factor,
      factorApplied: !foul,
      pointsAwarded: foul ? 0 : basePoints * factor,
    };
  });

  const remainingBefore = input.before.balls.filter((ball) => ball.id !== 0 && !ball.potted).length;
  const pottedSet = new Set(balls.map((item) => item.ball));
  const chaosClear =
    !foul &&
    remainingBefore >= 3 &&
    remainingBefore === pottedSet.size &&
    input.before.balls
      .filter((ball) => ball.id !== 0 && !ball.potted)
      .every((ball) => pottedSet.has(ball.id));
  const simultaneous = Math.max(1, balls.length);
  const subtotal = foul ? 0 : perBall.reduce((sum, item) => sum + item.pointsAwarded, 0);
  const chaosFactor = chaosClear ? 3 : 1;
  const total = Math.round(subtotal * simultaneous * chaosFactor);
  const abilityMultipliers: { source: string; value: number }[] = [];
  const breakdown: DetailedScoreBreakdown = {
    perBall,
    simultaneous,
    abilityMultipliers,
    chaosClear,
    total,
    pottedCount: balls.length,
    streak: {
      before: structuredClone(oldStreak),
      continuations: next.continuations,
      after: next.streak,
    },
    multipliers: { cards: [], amulets: [], specialBalls: [] },
    chaosClearMultiplier: chaosFactor,
    subtotal,
    scoringSuppressedByFoul: foul,
    suppressionReason: input.rule.foul ?? undefined,
  };
  return { breakdown, streak: next.streak };
}
