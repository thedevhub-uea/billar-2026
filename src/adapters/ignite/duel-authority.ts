import { z } from 'zod';
import { ENGINE_VERSION, PHYSICS_TICK_RATE, type PhysicsEvent } from '@shared';
import { GameEngine } from '../../engine/game-engine';
import { createGameRules } from '../../rules';
import { scoreShot } from '../../scoring';
import { progression } from '../../run';
import { gamePhysics } from './game-physics';
import { humanSnapshotSchema } from '../../storage/save-schema';
import { nickname } from '../../match-session';

export { nickname };
export { duelDelta, fieldDelta, applyDuelDelta } from './duel-delta';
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
  // Match the canonical wire order used after worker validation.
  return snapshot.parse(game.snapshot());
}
// Rules and scores consume all contacts. Only the presentation stream is bounded.
// Repeated sub-steps can otherwise exceed the frame budget on a crowded break.
export function presentationEvents(events: PhysicsEvent[]): PhysicsEvent[] {
  if (events.length <= 480) return events;
  // A 60-second solver window eventually fits in one bin. Even then there
  // are at most 120 pairs, 16 rails, 96 rattles, 16 pots and one end event.
  for (let width = 1; width <= 64 * PHYSICS_TICK_RATE * 2; width *= 2) {
    const strongest = new Map<string, PhysicsEvent>();
    for (const event of events) {
      if (event.type === 'shot_ended' || event.type === 'ball_potted') continue;
      const key =
        Math.floor(event.tick / width) +
        ':' +
        (event.type === 'ball_collision'
          ? 'b' + Math.min(event.a, event.b) + '-' + Math.max(event.a, event.b)
          : event.type === 'pocket_rattle'
            ? 'p' + event.ball + '-' + event.pocket
            : 'r' + event.ball);
      const old = strongest.get(key);
      if (!old || ('speed' in event && 'speed' in old && event.speed > old.speed))
        strongest.set(key, event);
    }
    const selected = new Set(strongest.values());
    const playback = events.filter(
      (e) => e.type === 'shot_ended' || e.type === 'ball_potted' || selected.has(e),
    );
    if (playback.length <= 480) return playback;
  }
  throw Error('Invalid presentation timeline');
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
    play: { shot, events: presentationEvents(result.events) },
    duration: Math.ceil((1000 * endTick) / PHYSICS_TICK_RATE),
  };
}
