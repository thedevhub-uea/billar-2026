import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { cpus } from 'node:os';
import { execFileSync } from 'node:child_process';
const server = await createServer({
  configFile: 'tests/browser/vite.config.ts',
  server: { host: '127.0.0.1', port: 4178 },
});
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'tests/browser/worker-harness.html');
  console.info(
    cpus()[0].model,
    browser.version(),
    execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  );
  console.info(
    await page.evaluate(async () => {
      const { gamePhysics: p } = await import('/src/adapters/ignite/game-physics.ts');
      const full = p.createRack('probe', 'run');
      const diamond = p.createRack('probe', 'duel');
      const pair = structuredClone(diamond);
      pair.balls = pair.balls.slice(0, 2);
      pair.balls[0].pos = { x: 0, z: 0.3 };
      pair.balls[1].pos = { x: 0, z: -0.3 };
      const play = (state, angle, power, x = 0) =>
        p.simulate(state, { angle, power, spin: { x, y: 0 } });
      let multi;
      for (let i = 0; i < 80; i++) {
        const args = [full, i * 0.00055, 0.93];
        if (play(...args).events.filter((e) => e.type === 'ball_potted' && e.ball).length >= 2) {
          multi = args;
          break;
        }
      }
      if (!multi) throw Error('Missing multi-pot fixture');
      return Object.entries({
        break: [diamond, 0, 0.85],
        direct: [pair, -Math.PI / 2, 0.42],
        bank: [pair, -0.23, 0.7],
        collisions: [full, 0, 0.77],
        multiple: multi,
        few: [pair, 0.35, 0.3],
        fifteen: [full, 0.04, 0.44],
        extreme: [full, 0, 1, 1],
      }).map(([name, args]) => {
        const { events } = play(...args);
        const times = Array.from({ length: 40 }, () => {
          const t = performance.now();
          play(...args);
          return performance.now() - t;
        }).sort((a, b) => a - b);
        const q = (f) => Number(times[Math.ceil(times.length * f) - 1].toFixed(2));
        return {
          name,
          angle: args[1],
          n: times.length,
          p50: q(0.5),
          p95: q(0.95),
          p99: q(0.99),
          max: q(1),
          pots: events.filter((e) => e.type === 'ball_potted' && e.ball).length,
          rails: events.filter((e) => e.type === 'cushion_hit').length,
          hits: events.filter((e) => e.type === 'ball_collision').length,
        };
      });
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
