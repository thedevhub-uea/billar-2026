import { createServer } from 'vite';
const server = await createServer({
  configFile: 'tests/browser/vite.config.ts',
  server: { middlewareMode: true, hmr: false },
});
try {
  const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
  const { gamePhysics: p } = await load('adapters/ignite/game-physics');
  const { plan, progression } = await load('run/index');
  const { searchCpuDecision } = await load('ai/planner');
  const { createGameRules, emptyEightBallRulesState } = await load('rules/index');
  const { scoreShot } = await load('scoring/index');
  const rules = createGameRules('loss');
  // Each full shot budget gives an upper bound on the targets reached by the same prefix.
  // Run allows free targeting even on a diamond. Use its actual foul policy in the planner.
  for (const variant of ['eight', 'nine']) {
    const rounds = Array.from({ length: 20 }, (_, i) => plan(i + 1)).filter(
      (r) => r.variant === variant && !r.boss,
    );
    for (const difficulty of ['easy', 'normal', 'hard']) {
      const scores = [];
      for (let sample = 0; sample < 8; sample++) {
        const seed = 'balance-' + sample;
        let state = p.createRack(seed, 'run', variant);
        let run = {
          ...progression.createRun(seed),
          shotsLeft: rounds[0].shots,
          target: rounds.at(-1).target,
        };
        let ballInHand = true,
          clear = false;
        for (let i = 0; run.shotsLeft > 0; i++) {
          const common = {
            mode: 'run',
            style: 'chaos',
            variant,
            shooter: 'player',
            isBreak: i === 0,
          };
          const context = {
            ...common,
            state,
            ballInHand,
            difficulty,
            seed: seed + ':' + i,
            rules: emptyEightBallRulesState(),
            streak: run.streak,
            legalTargetBalls: state.balls.filter((b) => b.id && !b.potted).map((b) => b.id),
          };
          const { action } = searchCpuDecision(
            context,
            p,
            {
              evaluate: (input) => rules.evaluate({ ...input, mode: 'run' }),
              getLegalTargets: ({ table }) =>
                table.balls.filter((b) => b.id && !b.potted).map((b) => b.id),
            },
            undefined,
            undefined,
            Infinity,
          );
          if (ballInHand) state = p.placeCueBall(state, action.cuePos, i === 0);
          const { events, finalState: after } = p.simulate(state, action.shot);
          const { result: rule } = rules.evaluate({
            ...common,
            state: context.rules,
            before: state,
            after,
            events,
          });
          const score = scoreShot({ events, before: state, after, rule, run });
          run = progression.applyShot(run, score, rule);
          ballInHand = rule.ballInHand;
          clear = score.breakdown.chaosClear;
          if (progression.roundStatus(run, after, score.breakdown) !== 'playing') break;
          state = after.balls.every((b) => !b.id || b.potted)
            ? p.createRack(seed + ':' + (i + 1), 'run', variant)
            : after;
        }
        scores.push({ points: run.score, clear });
      }
      console.info(
        variant,
        difficulty,
        JSON.stringify(scores),
        rounds
          .map((r) => r.round + '=' + scores.filter((s) => s.clear || s.points >= r.target).length)
          .join(' '),
      );
    }
  }
} finally {
  await server.close();
}
