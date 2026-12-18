import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
import process from 'node:process';
const server = await createServer({
  configFile: 'tests/browser/vite.config.ts',
  server: { host: '127.0.0.1', port: 4179 },
});
await server.listen();
const browser = await chromium.launch();
const games = [];
try {
  const jobs = [];
  for (const variant of ['eight', 'nine'])
    for (const pair of [
      ['easy', 'hard'],
      ['normal', 'hard'],
      ['easy', 'normal'],
    ]) {
      for (let i = 0; i < Number(process.argv[2] ?? 4); i++)
        for (const order of [pair, [...pair].reverse()])
          jobs.push({ variant, order, seed: variant + '-' + i });
    }
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls.local[0] + 'tests/browser/worker-harness.html');
      while (jobs.length) {
        const job = jobs.shift();
        const game = await page.evaluate(async ({ variant, order, seed }) => {
          const { gamePhysics: p } = await import('/src/adapters/ignite/game-physics.ts');
          const { createGameRules, emptyEightBallRulesState } = await import('/src/rules/index.ts');
          const { createCpuPort } = await import('/src/ai/index.ts');
          const r = createGameRules('loss'),
            shots = [];
          let metrics;
          const cpu = createCpuPort({
            observe: (m) => {
              metrics = m;
            },
          });
          let state = p.createRack(seed, 'duel', variant),
            rules = emptyEightBallRulesState(),
            ballInHand = true,
            shooter = 'player';
          for (let i = 0; i < 100; i++) {
            const difficulty = order[shooter === 'player' ? 0 : 1];
            const legalTargetBalls = r.getLegalTargets({
              state: rules,
              table: state,
              variant,
              shooter,
            });
            const isBreak = i === 0;
            const { action } = await cpu.chooseDecision({
              variant,
              style: 'classic',
              rules,
              state,
              shooter,
              legalTargetBalls,
              isBreak,
              ballInHand,
              difficulty,
              seed: seed + ':cpu:' + i,
            });
            if (ballInHand) state = p.placeCueBall(state, action.cuePos, isBreak);
            const { events, finalState } = p.simulate(state, action.shot);
            const { result, nextState } = r.evaluate({
              variant,
              style: 'classic',
              mode: 'duel',
              state: rules,
              shooter,
              before: state,
              after: finalState,
              events,
              isBreak,
            });
            shots.push({
              difficulty,
              ...metrics,
              action,
              foul: result.foul,
              pots: events.filter((e) => e.type === 'ball_potted').map((e) => e.ball),
            });
            if (result.winner) return { shots, winner: order[result.winner === 'player' ? 0 : 1] };
            state = finalState;
            rules = nextState;
            ballInHand = result.ballInHand;
            if (!result.keepsTurn) shooter = shooter === 'player' ? 'cpu' : 'player';
          }
          return { shots, winner: null };
        }, job);
        games.push({ ...job, ...game });
        console.info(job.seed, job.order.join('/'), game.winner, game.shots.length);
        writeFileSync('league.log', JSON.stringify(games));
      }
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
for (const level of ['easy', 'normal', 'hard']) {
  const shots = games.flatMap((g) => g.shots.filter((s) => s.difficulty === level));
  const times = shots.map((s) => s.ms).sort((a, b) => a - b);
  console.info(level, {
    shots: shots.length,
    fouls: shots.filter((s) => s.foul).length,
    timeouts: shots.filter((s) => s.reason === 'timeout').length,
    errors: shots.filter((s) => s.reason === 'error').length,
    fallbacks: shots.filter((s) => s.validation === 'executable').length,
    meanSimulations: shots.reduce((n, s) => n + s.simulations, 0) / shots.length,
    ms: [0.5, 0.95, 0.99, 1].map((q) => times[Math.ceil(q * times.length) - 1]),
  });
}
