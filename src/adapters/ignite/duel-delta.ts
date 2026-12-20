import type { EngineSnapshot } from '../../engine/game-engine';
import { humanSnapshotSchema } from '../../storage/save-schema';

// Keep precisely the same numbers as the JSON full snapshot. The official
// baseline is independent of animation, local interpolation and the camera.
export function duelDelta(before: EngineSnapshot, after: EngineSnapshot) {
  const { physics, ...game } = after;
  const previous = before.physics;
  if (
    before.seed !== after.seed ||
    previous.engineVersion !== physics.engineVersion ||
    previous.balls.length !== physics.balls.length ||
    JSON.stringify(previous.table) !== JSON.stringify(physics.table)
  )
    return;
  const balls = physics.balls.map((ball, i) =>
    JSON.stringify(ball) === JSON.stringify(previous.balls[i]) ? null : ball,
  );
  return { ...game, physics: { tick: physics.tick, balls } };
}

export function applyDuelDelta(
  before: EngineSnapshot,
  delta: NonNullable<ReturnType<typeof duelDelta>>,
) {
  const { balls, tick } = delta.physics;
  if (before.seed !== delta.seed || balls.length !== before.physics.balls.length)
    throw Error('Snapshot mismatch');
  return humanSnapshotSchema.parse({
    ...delta,
    physics: {
      ...before.physics,
      tick,
      balls: balls.map((ball, i) => (ball === null ? before.physics.balls[i] : ball)),
    },
  });
}
