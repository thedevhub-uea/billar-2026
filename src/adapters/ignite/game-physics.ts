import {
  ENGINE_VERSION,
  PHYSICS_TICK_RATE as rate,
  type PhysicsEvent,
  type PhysicsState,
  type ShotInput,
  type Vec2,
} from '@shared';
import type { PhysicsPort } from '../../engine/ports';
import { createRack } from './rack';
import { preset } from '../../ignite/fiber-settings';
import { Cloth } from '../../ignite/sim/cloth';
import { World } from '../../ignite/sim/world';
import type { Ball } from '../../ignite/sim/ball';
import { initialShot } from '../../ignite/sim/cue';
import { M, R, X, Z, holeRadius, pockets } from '../../ignite/sim/table';

/** Above the cloth. Only the cushion wood holds a ball there, so at rest it has left the table. */
const raised = (b: Ball) => b.p.y > R + 0.0001;
export function gameWorld() {
  return new World(new Cloth(preset('Performance')));
}
// IGNITE orders pockets from +Z, middle first. Pocket Chaos starts at the top left.
const pocketIds = [4, 3, 5, 1, 0, 2];
export function loadTable(world: World, state: PhysicsState, shot?: ShotInput) {
  world.reset();
  // The solver clock and cloth stay independent of display quality.
  world.hz = 480;
  world.iterations = 3;
  for (const b of state.balls) {
    if (b.potted) continue;
    const ball = world.balls[b.id];
    if (!ball) throw Error('Unsupported ball ID');
    ball.reset(b.pos.x, b.pos.z);
    ball.v.set(b.v.x, 0, b.v.z);
    ball.w.set(b.r.z / R, b.sw, -b.r.x / R);
  }
  if (
    shot &&
    shot.power > 0 &&
    !world.shoot({
      ...initialShot,
      angle: shot.angle,
      power: Math.min(1, shot.power),
      side: shot.spin.x * 0.49,
      vertical: shot.spin.y * 0.49,
    })
  )
    throw Error('Cue ball unavailable');
}

export const gamePhysics: PhysicsPort = {
  createRack,
  simulate(state, shot) {
    if (![shot.angle, shot.power, shot.spin.x, shot.spin.y].every(Number.isFinite))
      throw Error('Invalid shot');
    const w = gameWorld();
    loadTable(w, state, shot);
    const events: PhysicsEvent[] = [];
    let tick = 0;
    const removed = new Set<number>();
    w.onContact = ({ id: ball, kind, otherId, pocket, impulse, speed = impulse / M }) => {
      if (removed.has(ball) || (otherId !== undefined && removed.has(otherId))) return;

      if (kind === 'ball' && otherId !== undefined)
        events.push({ tick, type: 'ball_collision', a: ball, b: otherId, speed });
      if (kind === 'rail') events.push({ tick, type: 'cushion_hit', ball, speed });
      if ((kind === 'lip' || kind === 'drop') && pocket !== undefined) {
        events.push({
          tick,
          type: kind === 'lip' ? 'pocket_rattle' : 'ball_potted',
          ball,
          pocket: pocketIds[pocket]!,
        });
        if (kind === 'drop') removed.add(ball);
      }
    };
    do {
      tick++;
      w.advance(1 / rate);
      if (tick >= rate * 60) throw Error('Shot did not settle');
    } while (
      w.stroke ||
      w.balls.some(
        (b) =>
          b.active &&
          b.bag < 0 &&
          b.p.y >= 0 &&
          (b.v.lengthSq() > 1e-6 || b.w.lengthSq() > 0.0025 || (raised(b) && !b.supported)),
      ) ||
      w.nets.some((n) => n.load && !n.asleep)
    );
    events.push({ tick, type: 'shot_ended' });
    const finalState = structuredClone(state);
    finalState.engineVersion = ENGINE_VERSION;
    finalState.tick += tick;
    for (const b of finalState.balls) {
      if (b.potted) continue;
      const ball = w.balls[b.id]!;
      b.pos = { x: ball.p.x, z: ball.p.z };
      b.potted = removed.has(b.id) || ball.p.y < 0 || raised(ball);
      b.v = { x: 0, z: 0 };
      b.r = { x: 0, z: 0 };
      b.sw = 0;
    }
    return { events, finalState };
  },
  placeCueBall(state, pos: Vec2, isBreak = false) {
    if (isBreak && pos.x > -state.table.width / 4) throw Error('Place behind the head string');
    if (![pos.x, pos.z].every(Number.isFinite)) throw new Error('Invalid cue-ball position');
    if (Math.abs(pos.x) > X - R || Math.abs(pos.z) > Z - R)
      throw new Error('Cue-ball position is outside the playable table');
    if (
      state.balls.some(
        (ball) =>
          ball.id !== 0 &&
          !ball.potted &&
          Math.hypot(ball.pos.x - pos.x, ball.pos.z - pos.z) < 2 * R,
      )
    )
      throw new Error('Cue-ball position overlaps another ball');
    if (
      pockets.some((pocket) => Math.hypot(pocket.x - pos.x, pocket.z - pos.z) < holeRadius + 0.002)
    )
      throw new Error('Cue-ball position overlaps a pocket');
    const next = structuredClone(state);
    const cue = next.balls.find((ball) => ball.id === 0);
    if (!cue) throw new Error('Physics state is missing the cue ball (id 0).');
    cue.pos = { ...pos };
    cue.v = { x: 0, z: 0 };
    cue.r = { x: 0, z: 0 };
    cue.sw = 0;
    cue.potted = false;
    return next;
  },
};
