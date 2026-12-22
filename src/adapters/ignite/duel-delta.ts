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

type FullDelta = NonNullable<ReturnType<typeof duelDelta>>;
type FieldDelta = Pick<FullDelta, 'seed' | 'physics'> &
  Partial<Omit<FullDelta, 'seed' | 'physics'>> & { fields: true };

// Protocol 2 only. The previous official revision is always the reference.
// Keep explicit null transitions and replace changed structures atomically.
export function fieldDelta(before: EngineSnapshot, after: EngineSnapshot): FieldDelta | undefined {
  const full = duelDelta(before, after);
  // A merge cannot remove a field, so that transition needs the complete snapshot.
  if (!full || Object.keys(before).some((key) => !(key in after))) return;
  const { seed, physics, ...domain } = full;
  const changes: FieldDelta = { seed, physics, fields: true };
  for (const key of Object.keys(domain) as (keyof typeof domain)[]) {
    const value = domain[key];
    if (
      value === before[key] ||
      (typeof value === 'object' && JSON.stringify(value) === JSON.stringify(before[key]))
    )
      continue;
    Object.assign(changes, { [key]: value });
  }
  return changes;
}
export function applyDuelDelta(before: EngineSnapshot, delta: FullDelta | FieldDelta) {
  const { balls, tick } = delta.physics;
  if (before.seed !== delta.seed || balls.length !== before.physics.balls.length)
    throw Error('Snapshot mismatch');
  return humanSnapshotSchema.parse({
    ...('fields' in delta && delta.fields === true ? before : {}),
    ...delta,
    physics: {
      ...before.physics,
      tick,
      balls: balls.map((ball, i) => (ball === null ? before.physics.balls[i] : ball)),
    },
  });
}
