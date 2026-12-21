import { searchCpuDecision } from '../src/ai/planner';
import { gamePhysics } from '../src/adapters/ignite/game-physics';
import { snapshot } from '../src/adapters/ignite/duel-authority';
import { createGameRules } from '../src/rules';

// Test client only. The server chooses the rack and receives ordinary placement and shot commands.
export function plan(saved: unknown) {
  const g = snapshot.parse(saved);
  const rules = createGameRules('loss');
  const turn = { shooter: g.turn, variant: g.variant, style: g.style };
  const legalTargetBalls = rules.getLegalTargets({
    ...turn,
    state: g.rulesState,
    table: g.physics,
  });
  const { action } = searchCpuDecision(
    {
      ...turn,
      state: g.physics,
      rules: g.rulesState,
      legalTargetBalls,
      ballInHand: g.ballInHand,
      isBreak: g.isBreak,
      difficulty: 'hard',
      streak: g.sides[g.turn].streak,
      seed: g.seed + ':test:' + g.shotCount,
    },
    gamePhysics,
    rules,
  );
  const { angle } = action.shot;
  return {
    place: action.cuePos,
    shot: { ...action.shot, angle: Math.atan2(Math.sin(angle), Math.cos(angle)) },
  };
}
