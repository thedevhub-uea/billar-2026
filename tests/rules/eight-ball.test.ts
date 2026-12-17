import { describe, expect, it } from 'vitest';
import type { BallState, PhysicsEvent, PhysicsState } from '@shared';
import { createEightBallRules, emptyEightBallRulesState } from '../../src/rules';

const rules = createEightBallRules();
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

function state(ids = [0, 1, 8, 9], potted: number[] = []): PhysicsState {
  return {
    tick: 0,
    balls: ids.map((id) => ball(id, potted.includes(id))),
    table,
    engineVersion: 'test',
  };
}

function evaluate({
  ids = [0, 1, 8, 9],
  potted = [],
  events = [],
  assigned = false,
  shooter = 'player',
  isBreak = false,
}: {
  ids?: number[];
  potted?: number[];
  events?: PhysicsEvent[];
  assigned?: boolean;
  shooter?: 'player' | 'cpu';
  isBreak?: boolean;
} = {}) {
  const before = state(ids);
  const after = state(ids, potted);
  return rules.evaluate({
    mode: 'duel',
    shooter,
    isBreak,
    state: assigned ? { groups: { player: 'solids', cpu: 'stripes' } } : emptyEightBallRulesState(),
    events,
    before,
    after,
  });
}

const collision = (tick: number, a: number, b: number): PhysicsEvent => ({
  tick,
  type: 'ball_collision',
  a,
  b,
  speed: 1,
});
const pot = (tick: number, ballId: number): PhysicsEvent => ({
  tick,
  type: 'ball_potted',
  ball: ballId,
  pocket: 0,
});

describe('Eight-ball rules', () => {
  it('starts with unassigned groups and assigns opposite groups after a legal first pot', () => {
    expect(emptyEightBallRulesState()).toEqual({ groups: { player: null, cpu: null } });
    const result = evaluate({
      events: [collision(1, 0, 1), pot(4, 1)],
      potted: [1],
    });
    expect(result.result.foul).toBeNull();
    expect(result.nextState.groups).toEqual({ player: 'solids', cpu: 'stripes' });
    expect(result.result.keepsTurn).toBe(true);
  });

  it('does not assign groups when there is no legal pot or a scratch', () => {
    expect(evaluate({ events: [collision(1, 0, 1)] }).nextState.groups.player).toBeNull();
    const scratched = evaluate({
      events: [collision(1, 0, 1), pot(2, 1), pot(3, 0)],
      potted: [0, 1],
    });
    expect(scratched.result.foul).toBe('scratch');
    expect(scratched.nextState.groups.player).toBeNull();
    expect(scratched.result.ballInHand).toBe(true);
  });

  it('detects no contact and grants ball in hand to the opponent', () => {
    const result = evaluate();
    expect(result.result).toMatchObject({ foul: 'no_contact', keepsTurn: false, ballInHand: true });
  });

  it('detects wrong first contact independent of collision endpoint order', () => {
    for (const event of [collision(1, 0, 9), collision(1, 9, 0)]) {
      const result = evaluate({ events: [event], assigned: true });
      expect(result.result).toMatchObject({
        foul: 'wrong_ball_first',
        keepsTurn: false,
        ballInHand: true,
      });
    }
  });

  it('treats a same-tick legal and illegal first contact as a foul regardless of event order', () => {
    for (const events of [
      [collision(3, 0, 1), collision(3, 0, 9)],
      [collision(3, 0, 9), collision(3, 1, 0)],
    ]) {
      expect(evaluate({ events, assigned: true }).result.foul).toBe('wrong_ball_first');
    }
    expect(
      evaluate({
        events: [
          collision(3, 0, 1),
          collision(3, 0, 2),
          { tick: 4, type: 'cushion_hit', ball: 1, speed: 1 },
        ],
        assigned: true,
      }).result.foul,
    ).toBeNull();
  });

  it('detects a premature eight as a loss even after a legal first contact', () => {
    const result = evaluate({
      events: [collision(1, 0, 1), pot(6, 8)],
      potted: [8],
      assigned: true,
    });
    expect(result.result.winner).toBe('cpu');
  });

  it('does not make the eight legal by clearing the last group ball in the same shot', () => {
    const before = state([0, 1, 8]);
    const after = state([0, 1, 8], [1, 8]);
    const result = rules.evaluate({
      mode: 'duel',
      shooter: 'player',
      isBreak: false,
      state: { groups: { player: 'solids', cpu: 'stripes' } },
      events: [collision(1, 0, 1), pot(3, 1), pot(4, 8)],
      before,
      after,
    });
    expect(result.result.winner).toBe('cpu');
  });

  it('preserves scratch information when the eight is lost simultaneously', () => {
    const result = evaluate({
      events: [collision(1, 0, 1), pot(3, 0), pot(3, 8)],
      potted: [0, 8],
      assigned: true,
    });
    expect(result.result).toMatchObject({ winner: 'cpu', foul: 'scratch', ballInHand: true });
  });

  it('wins when the shooter has cleared their group and legally pots the eight', () => {
    const before = state([0, 8]);
    const after = state([0, 8], [8]);
    const result = rules.evaluate({
      mode: 'duel',
      shooter: 'player',
      isBreak: false,
      state: { groups: { player: 'solids', cpu: 'stripes' } },
      events: [collision(1, 0, 8), pot(4, 8)],
      before,
      after,
    });
    expect(result.result).toMatchObject({ winner: 'player', foul: null, keepsTurn: true });
  });

  it('does not declare an automatic loss for the eight on the break', () => {
    const result = evaluate({
      isBreak: true,
      events: [collision(1, 0, 8), pot(2, 8)],
      potted: [8],
    });
    expect(result.result.winner).toBeUndefined();
    expect(result.pendingDecision).toBe('eight_on_break');
    expect(result.nextState.groups.player).toBeNull();
  });

  it('detects no cushion strictly after contact only when no object ball was potted', () => {
    expect(evaluate({ events: [collision(1, 0, 1)] }).result.foul).toBe('no_cushion_after_contact');
    expect(
      evaluate({
        events: [collision(1, 0, 1), { tick: 2, type: 'cushion_hit', ball: 1, speed: 1 }],
      }).result.foul,
    ).toBeNull();
    expect(
      evaluate({
        events: [collision(1, 0, 1), { tick: 1, type: 'cushion_hit', ball: 1, speed: 1 }],
      }).result.foul,
    ).toBe('no_cushion_after_contact');
  });

  it('passes the turn and ball in hand after a foul', () => {
    const result = evaluate({ assigned: true, events: [] });
    expect(result.result.keepsTurn).toBe(false);
    expect(result.result.ballInHand).toBe(true);
  });
});
