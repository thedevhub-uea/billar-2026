import type { BallId, FoulType, PhysicsEvent, RuleResult } from '@shared';
import type { RulesPort } from '../engine/ports';
import type { BallGroup, EightBallRulesState, RuleEvaluation, RuleInput } from './types';

export function emptyEightBallRulesState(): EightBallRulesState {
  return { groups: { player: null, cpu: null } };
}

function opponent(shooter: 'player' | 'cpu'): 'player' | 'cpu' {
  return shooter === 'player' ? 'cpu' : 'player';
}

function groupForBall(id: BallId): BallGroup | null {
  if (id >= 1 && id <= 7) return 'solids';
  if (id >= 9 && id <= 15) return 'stripes';
  return null;
}

function pottedInShot(events: PhysicsEvent[]): Set<BallId> {
  return new Set(events.flatMap((event) => (event.type === 'ball_potted' ? [event.ball] : [])));
}

function pottedOffTable(input: RuleInput): BallId[] {
  const eventPots = pottedInShot(input.events);
  return input.after.balls
    .filter((ball) => {
      const before = input.before.balls.find((item) => item.id === ball.id);
      return before && !before.potted && ball.potted && !eventPots.has(ball.id);
    })
    .map((ball) => ball.id);
}

function firstCueContact(input: RuleInput): { tick: number; balls: BallId[] } | null {
  const contacts = input.events.flatMap((event) => {
    if (event.type !== 'ball_collision') return [];
    if (event.a === 0 && event.b !== 0) return [{ tick: event.tick, ball: event.b }];
    if (event.b === 0 && event.a !== 0) return [{ tick: event.tick, ball: event.a }];
    return [];
  });
  if (contacts.length === 0) return null;
  const tick = Math.min(...contacts.map((contact) => contact.tick));
  return {
    tick,
    balls: [...new Set(contacts.filter((item) => item.tick === tick).map((item) => item.ball))],
  };
}

function hasCushionAfterContact(input: RuleInput, contactTick: number): boolean {
  return input.events.some(
    (event) => event.type === 'cushion_hit' && event.ball !== 0 && event.tick > contactTick,
  );
}

function allGroupBallsCleared(input: RuleInput, group: BallGroup): boolean {
  return input.before.balls.every((ball) => ball.potted || groupForBall(ball.id) !== group);
}

function legalFirstContact(input: RuleInput, first: { tick: number; balls: BallId[] }): boolean {
  const shooterGroup = input.state.groups[input.shooter];
  const mayPlayEight = shooterGroup !== null && allGroupBallsCleared(input, shooterGroup);
  return first.balls.every((id) => {
    if (id === 8) return mayPlayEight;
    const group = groupForBall(id);
    return group !== null && (shooterGroup === null || group === shooterGroup);
  });
}

function chooseFoul(
  input: RuleInput,
  contact: { tick: number; balls: BallId[] } | null,
): FoulType | null {
  const potted = pottedInShot(input.events);
  if (potted.has(0)) return 'scratch';
  if (pottedOffTable(input).length > 0) return 'ball_off_table';
  if (contact === null) return 'no_contact';
  if (!legalFirstContact(input, contact)) return 'wrong_ball_first';
  if (
    input.mode === 'duel' &&
    [...potted].every((id) => id === 0) &&
    !hasCushionAfterContact(input, contact.tick)
  )
    return 'no_cushion_after_contact';
  return null;
}

function legalObjectPots(input: RuleInput, potted: Set<BallId>): BallId[] {
  const group = input.state.groups[input.shooter];
  return [...potted]
    .filter((id) => id !== 0 && id !== 8 && group !== null && groupForBall(id) === group)
    .sort((a, b) => {
      const at =
        input.events.find((event) => event.type === 'ball_potted' && event.ball === a)?.tick ?? 0;
      const bt =
        input.events.find((event) => event.type === 'ball_potted' && event.ball === b)?.tick ?? 0;
      return at - bt || a - b;
    });
}

function baseFoulResult(input: RuleInput, foul: FoulType | null): RuleResult {
  return {
    foul,
    keepsTurn: false,
    ballInHand: foul !== null,
  };
}

export function evaluateEightBall(input: RuleInput): RuleEvaluation {
  const state = structuredClone(input.state);
  const potted = pottedInShot(input.events);
  const eightPotted = potted.has(8) || pottedOffTable(input).includes(8);
  const cuePotted = potted.has(0) || pottedOffTable(input).includes(0);
  const contact = firstCueContact(input);
  const foul = chooseFoul(input, contact);

  if (input.isBreak && eightPotted) {
    const result = baseFoulResult(
      input,
      cuePotted ? 'scratch' : foul === 'ball_off_table' ? foul : null,
    );
    return { result, nextState: state, pendingDecision: 'eight_on_break' };
  }

  const shooterGroup = state.groups[input.shooter];
  const mayPlayEight = shooterGroup !== null && allGroupBallsCleared(input, shooterGroup);
  const prematureEight = eightPotted && !mayPlayEight;
  const result = baseFoulResult(input, foul);

  if (prematureEight || (eightPotted && mayPlayEight && cuePotted)) {
    result.winner = opponent(input.shooter);
    result.keepsTurn = false;
  } else if (eightPotted && mayPlayEight && foul === null) {
    result.winner = input.shooter;
    result.keepsTurn = true;
  } else if (foul === null) {
    if (state.groups[input.shooter] === null) {
      const firstGroupPot = [...potted]
        .filter((id) => id !== 0 && id !== 8 && groupForBall(id) !== null)
        .sort((a, b) => {
          const at =
            input.events.find((event) => event.type === 'ball_potted' && event.ball === a)?.tick ??
            0;
          const bt =
            input.events.find((event) => event.type === 'ball_potted' && event.ball === b)?.tick ??
            0;
          return at - bt || a - b;
        })[0];
      const assigned = firstGroupPot === undefined ? null : groupForBall(firstGroupPot);
      if (assigned) {
        state.groups[input.shooter] = assigned;
        state.groups[opponent(input.shooter)] = assigned === 'solids' ? 'stripes' : 'solids';
      }
    }
    result.keepsTurn = legalObjectPots({ ...input, state }, potted).length > 0;
  }

  return { result, nextState: state };
}

export function createEightBallRules(): RulesPort {
  return {
    evaluate: evaluateEightBall,
    getLegalTargets({ shooter, state, table }) {
      const group = state.groups[shooter];
      const live = table.balls.filter((ball) => !ball.potted && ball.id !== 0);
      if (group === null) return live.filter((ball) => ball.id !== 8).map((ball) => ball.id);
      const own = live.filter((ball) => groupForBall(ball.id) === group);
      return own.length > 0
        ? own.map((ball) => ball.id)
        : live.filter((ball) => ball.id === 8).map((ball) => ball.id);
    },
  };
}

export function createGameRules(): RulesPort {
  const eightBall = createEightBallRules();
  return {
    ...eightBall,
    evaluate(input) {
      if (input.mode === 'duel') return eightBall.evaluate(input);
      const state = structuredClone(input.state);
      const potted = pottedInShot(input.events);
      const foul: FoulType | null = potted.has(0)
        ? 'scratch'
        : pottedOffTable(input).length > 0
          ? 'ball_off_table'
          : firstCueContact(input) === null
            ? 'no_contact'
            : null;
      const result = {
        foul,
        keepsTurn: foul === null && [...potted].some((id) => id !== 0),
        ballInHand: foul !== null,
      };
      return { result, nextState: state };
    },
  };
}
