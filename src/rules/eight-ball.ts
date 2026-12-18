import type { BallId, FoulType, RuleResult } from '@shared';
import { chooseFoul, firstCueContact, pottedInShot, pottedOffTable } from './contact';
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

function allGroupBallsCleared(input: RuleInput, group: BallGroup): boolean {
  return input.before.balls.every((ball) => ball.potted || groupForBall(ball.id) !== group);
}

function legalFirstContact(input: RuleInput, first: { tick: number; balls: BallId[] }): boolean {
  const shooterGroup = input.state.groups[input.shooter];
  const mayPlayEight =
    shooterGroup !== null
      ? allGroupBallsCleared(input, shooterGroup)
      : input.before.balls.every((b) => b.potted || b.id === 0 || b.id === 8);
  return first.balls.every((id) => {
    if (id === 8) return mayPlayEight;
    const group = groupForBall(id);
    return group !== null && (shooterGroup === null || group === shooterGroup);
  });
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
  const foul = chooseFoul(input, contact, legalFirstContact);

  if (input.isBreak && eightPotted) {
    const result = baseFoulResult(
      input,
      cuePotted ? 'scratch' : foul === 'ball_off_table' ? foul : null,
    );
    return { result, nextState: state, pendingDecision: 'eight_on_break' };
  }

  const shooterGroup = state.groups[input.shooter];
  const mayPlayEight =
    shooterGroup !== null
      ? allGroupBallsCleared(input, shooterGroup)
      : input.before.balls.every((b) => b.potted || b.id === 0 || b.id === 8);
  const prematureEight = eightPotted && !mayPlayEight;
  const result = baseFoulResult(input, foul);

  if (prematureEight || (eightPotted && foul !== null)) {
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
      if (group === null && live.some((b) => b.id !== 8))
        return live.filter((ball) => ball.id !== 8).map((ball) => ball.id);
      const own = live.filter((ball) => groupForBall(ball.id) === group);
      return own.length > 0
        ? own.map((ball) => ball.id)
        : live.filter((ball) => ball.id === 8).map((ball) => ball.id);
    },
  };
}
