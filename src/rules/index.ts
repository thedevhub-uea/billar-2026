export * from './eight-ball';
export type {
  BallGroup,
  EightBallRulesState,
  LegalTargetsInput,
  RuleEvaluation,
  RuleInput,
  RulesPort,
} from './types';

import { createEightBallRules } from './eight-ball';
import { evaluateNineBall, lowest } from './nine-ball';
import { chooseFoul, firstCueContact, pottedInShot } from './contact';
import type { RulesPort } from './types';
export * from './nine-ball';

export function createGameRules(breakEight: 'pending' | 'loss' = 'pending'): RulesPort {
  const eight = createEightBallRules();
  return {
    getLegalTargets(input) {
      if (input.variant === 'nine') return lowest(input.table);
      if (input.style === 'chaos')
        return input.table.balls.filter((b) => b.id && !b.potted).map((b) => b.id);
      return eight.getLegalTargets(input);
    },
    evaluate(input) {
      if (input.mode === 'duel' && input.variant === 'nine') return evaluateNineBall(input);
      if (input.mode === 'duel' && input.style !== 'chaos') {
        const evaluation = eight.evaluate(input);
        if (evaluation.pendingDecision && breakEight === 'loss') {
          return {
            nextState: evaluation.nextState,
            result: {
              ...evaluation.result,
              ballInHand: false,
              winner: input.shooter === 'player' ? 'cpu' : 'player',
            },
          };
        }
        return evaluation;
      }
      const foul = chooseFoul(input, firstCueContact(input), () => true);
      return {
        nextState: structuredClone(input.state),
        result: {
          foul,
          keepsTurn: !foul && pottedInShot(input.events).size > 0,
          ballInHand: !!foul,
        },
      };
    },
  };
}
