import type { BallId, PhysicsEvent, PhysicsState, RuleResult } from '@shared';
import type { Shooter } from '../engine/ports';

export type BallGroup = 'solids' | 'stripes';

export interface EightBallRulesState {
  groups: Record<Shooter, BallGroup | null>;
}

export interface RuleInput {
  mode: 'run' | 'duel';
  shooter: Shooter;
  isBreak: boolean;
  state: EightBallRulesState;
  events: PhysicsEvent[];
  before: PhysicsState;
  after: PhysicsState;
}

export interface RuleEvaluation {
  result: RuleResult;
  nextState: EightBallRulesState;
  /** The break-eight rule is intentionally unresolved; callers must pause for a decision. */
  pendingDecision?: 'eight_on_break';
}

export interface LegalTargetsInput {
  shooter: Shooter;
  state: EightBallRulesState;
  table: PhysicsState;
}

export interface RulesPort {
  evaluate(input: RuleInput): RuleEvaluation;
  getLegalTargets(input: LegalTargetsInput): BallId[];
}
