import type { PhysicsState } from '@shared';
import { chooseFoul, firstCueContact, pottedInShot, pottedOffTable } from './contact';
import type { RuleInput, RuleEvaluation } from './types';

export function lowest(table: PhysicsState): number[] {
  const live = table.balls.filter((b) => b.id > 0 && !b.potted);
  return live.length ? [Math.min(...live.map((b) => b.id))] : [];
}

export function evaluateNineBall(input: RuleInput): RuleEvaluation {
  const target = lowest(input.before)[0];
  const foul = chooseFoul(input, firstCueContact(input), (_, contact) =>
    contact.balls.every((id) => id === target),
  );
  const pots = pottedInShot(input.events);
  const terminal = input.style !== 'chaos' && (pots.has(9) || pottedOffTable(input).includes(9));
  const other = input.shooter === 'player' ? 'cpu' : 'player';
  return {
    nextState: structuredClone(input.state),
    result: {
      foul,
      keepsTurn: !foul && pots.size > 0,
      ballInHand: !!foul && !terminal,
      ...(terminal ? { winner: foul ? other : input.shooter } : {}),
    },
  };
}
