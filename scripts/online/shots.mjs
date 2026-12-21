// Random legal matches against the resolver of the server. Every shot has to end.
// Usage: node scripts/online/shots.mjs [seconds] [seed]. Requires pnpm build:release.
import { setPriority } from 'node:os';
import process from 'node:process';
import { deal, resolveAction } from '../../.ignite/table/duel.js';

const seconds = Number(process.argv[2] ?? 60),
  seed = Number(process.argv[3] ?? 1);
if (!(seconds >= 1 && seconds <= 3600) || !Number.isSafeInteger(seed)) throw Error('Arguments');
// The search may share the machine with other work.
setPriority(19);
let state = seed >>> 0;
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const report = { seed, seconds, matches: 0, shots: 0, refused: [] };
const end = Date.now() + seconds * 1000;
while (Date.now() < end) {
  const variant = report.matches++ % 2 ? 'nine' : 'eight';
  let game = deal({ variant, style: 'chaos' }, seed + '-' + report.matches);
  while (game.phase !== 'game_over' && Date.now() < end) {
    let data;
    if (game.phase === 'placing') {
      const free = (z) =>
        game.physics.balls.every(
          (b) => !b.id || b.potted || Math.hypot(b.pos.x + 0.635, b.pos.z - z) > 0.058,
        );
      const spots = Array.from(
        { length: 20 },
        (_, i) => Math.ceil(i / 2) * 0.05 * (i % 2 ? 1 : -1),
      );
      data = { place: { x: -0.635, z: spots.find(free) } };
    } else {
      report.shots++;
      data = {
        shot: {
          angle: game.isBreak ? 0 : (random() * 2 - 1) * Math.PI,
          power: game.isBreak ? 0.85 : 0.15 + random() * 0.8,
          spin: { x: random() - 0.5, y: random() - 0.5 },
        },
      };
    }
    try {
      game = resolveAction(game, game.turn === 'player' ? 0 : 1, data).game;
    } catch (e) {
      report.refused.push({ error: e.message, game, data });
      break;
    }
  }
}
console.info(JSON.stringify(report));
if (report.refused.length) process.exitCode = 1;
