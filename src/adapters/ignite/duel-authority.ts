import { z } from 'zod';
import { ENGINE_VERSION, PHYSICS_TICK_RATE } from '@shared';
import { GameEngine } from '../../engine/game-engine';
import { createGameRules } from '../../rules';
import { scoreShot } from '../../scoring';
import { progression } from '../../run';
import { gamePhysics } from './game-physics';
import { humanSnapshotSchema } from '../../storage/save-schema';
import { nickname } from '../../match-session';

export { nickname };
export { duelDelta, applyDuelDelta } from './duel-delta';
export const configuration = z.strictObject({
  variant: z.enum(['eight', 'nine']),
  style: z.enum(['classic', 'chaos']),
});
const finite = z.number().finite();
const shot = z.strictObject({
  angle: finite.min(-Math.PI).max(Math.PI),
  power: finite.min(0.03).max(1),
  spin: z
    .strictObject({ x: finite.min(-1).max(1), y: finite.min(-1).max(1) })
    .refine(({ x, y }) => Math.hypot(x, y) <= 1 + Number.EPSILON),
});
export const action = z.union([
  z.strictObject({
    place: z.strictObject({ x: finite.min(-1.27).max(1.27), z: finite.min(-0.635).max(0.635) }),
  }),
  z.strictObject({ shot }),
]);
export const snapshot = humanSnapshotSchema.refine(
  (g) =>
    g.physics.engineVersion === ENGINE_VERSION &&
    g.physics.balls.length === (g.variant === 'eight' ? 16 : 10),
);
export function tableEngine() {
  const game = new GameEngine({
    ports: {
      physics: gamePhysics,
      rules: createGameRules('loss'),
      run: progression,
      scoring: { score: scoreShot },
      cpu: {
        chooseDecision() {
          throw Error('Human seat');
        },
      },
    },
  });
  game.setOpponent('human');
  return game;
}
export function deal(config: unknown, seed: string) {
  const { style, variant } = configuration.parse(config);
  const game = tableEngine();
  game.startDuel('normal', seed, variant, style);
  game.beginRound();
  return game.snapshot()!;
}
export function resolveAction(saved: unknown, seat: number, input: unknown) {
  const before = snapshot.parse(saved);
  const command = action.parse(input);
  if (seat !== (before.turn === 'player' ? 0 : 1)) throw Error('Turn');
  const game = tableEngine();
  game.restore(before);
  if ('place' in command) {
    game.placeCueBall(command.place);
    return { game: game.snapshot()! };
  }
  game.startCharging();
  game.shoot(command.shot);
  const { shot, result, endTick } = game.currentPlayback!;
  game.skipPlayback();
  const after = snapshot.parse(game.snapshot());
  return {
    game: after,
    play: { shot, events: result.events },
    duration: Math.ceil((1000 * endTick) / PHYSICS_TICK_RATE),
  };
}
