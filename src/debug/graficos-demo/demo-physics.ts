/**
 * DemoPhysics: a TOY physics, only to try the graphics part without the real one.
 * It is NOT the game's physics (that belongs to group 1) and must not be used outside
 * the graphics demo page.
 *
 * Straight lines with constant friction, elastic ball-ball hits, a rectangular table and
 * circular pockets. Its one important feature is that `simulate()` also returns the
 * `trajectory` that graphics need to animate a shot (see src/render/contracts.ts).
 */
import { ENGINE_VERSION } from '@shared';
import type {
  BallState,
  GameMode,
  PhysicsEvent,
  PhysicsState,
  ShotInput,
  ShotResult,
  TableGeometry,
} from '@shared';
import { seededRandom } from '../../engine/mocks';
import type { PhysicsPort } from '../../engine/ports';
import type { BallTrajectory } from '../../render/contracts';
import { TrajectoryRecorder } from '../../render/trajectory';

const R = 0.028575;
const W = 2.24;
const H = 1.12;
const TICK = 1 / 120;
const SUBSTEPS = 4;
const FRICTION = 0.85; // m/s² of rolling deceleration (arcade: a bit low)
const BALL_E = 0.95;
const CUSHION_E = 0.78;
const MAX_SPEED = 6;
const MAX_TICKS = 120 * 20;

export const DEMO_TABLE: TableGeometry = {
  width: W,
  height: H,
  ballRadius: R,
  cushions: [
    [
      { x: -W / 2, z: -H / 2 },
      { x: W / 2, z: -H / 2 },
      { x: W / 2, z: H / 2 },
      { x: -W / 2, z: H / 2 },
      { x: -W / 2, z: -H / 2 },
    ],
  ],
  pockets: [
    { center: { x: -W / 2, z: -H / 2 }, radius: 0.06 },
    { center: { x: 0, z: -H / 2 - 0.01 }, radius: 0.055 },
    { center: { x: W / 2, z: -H / 2 }, radius: 0.06 },
    { center: { x: -W / 2, z: H / 2 }, radius: 0.06 },
    { center: { x: 0, z: H / 2 + 0.01 }, radius: 0.055 },
    { center: { x: W / 2, z: H / 2 }, radius: 0.06 },
  ],
};

/** 8 in the middle of the third row; apex on the foot spot, pointing at the cue ball. */
const RACK_ORDER = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
const NINE_ORDER = [1, 2, 3, 4, 9, 5, 6, 7, 8];

export type DemoShotResult = ShotResult & { trajectory: BallTrajectory };

export function ballAt(id: number, x: number, z: number): BallState {
  return { id, pos: { x, z }, v: { x: 0, z: 0 }, r: { x: 0, z: 0 }, sw: 0, potted: false };
}

export class DemoPhysics implements PhysicsPort {
  createRack(seed: string, mode: GameMode): PhysicsState {
    const rand = seededRandom(`rack:${seed}`);
    const balls: BallState[] = [ballAt(0, -W / 4, 0)];
    const order = mode === 'duel' ? NINE_ORDER : RACK_ORDER;
    const rows = mode === 'duel' ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5];
    let k = 0;
    rows.forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const id = order[k++];
        if (id === undefined) return;
        const jitter = () => (rand() - 0.5) * 0.0006;
        const x = W / 4 + row * R * Math.sqrt(3) * 1.002 + jitter();
        const z = (i - (count - 1) / 2) * R * 2.004 + jitter();
        balls.push(ballAt(id, x, z));
      }
    });
    return { tick: 0, balls, table: DEMO_TABLE, engineVersion: ENGINE_VERSION };
  }

  simulate(state: PhysicsState, shot: ShotInput): DemoShotResult {
    const next = structuredClone(state);
    const live = next.balls;
    const events: PhysicsEvent[] = [];
    const recorder = new TrajectoryRecorder(
      live.map((b) => b.id),
      0,
      1,
    );
    const cue = live.find((b) => b.id === 0);
    const dirX = Math.cos(shot.angle);
    const dirZ = Math.sin(shot.angle);
    let follow = 0;
    let english = 0;
    if (cue && !cue.potted) {
      const speed = 0.3 + Math.min(Math.max(shot.power, 0), 1) * (MAX_SPEED - 0.3);
      cue.v = { x: dirX * speed, z: dirZ * speed };
      follow = shot.spin.y;
      english = shot.spin.x;
    }
    let cueHitSomething = false;
    const touching = new Set<string>();
    recorder.record(live.map((b) => b.pos));

    let tick = 0;
    for (; tick < MAX_TICKS; tick++) {
      const h = TICK / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        for (const b of live) {
          if (b.potted) continue;
          const speed = Math.hypot(b.v.x, b.v.z);
          if (speed === 0) continue;
          const slow = Math.max(0, speed - FRICTION * h);
          const k = slow < 0.004 ? 0 : slow / speed;
          b.v.x *= k;
          b.v.z *= k;
          b.pos.x += b.v.x * h;
          b.pos.z += b.v.z * h;
        }
        // Pockets
        for (const b of live) {
          if (b.potted) continue;
          const p = DEMO_TABLE.pockets.findIndex(
            (pk) => Math.hypot(b.pos.x - pk.center.x, b.pos.z - pk.center.z) < pk.radius,
          );
          if (p >= 0) {
            b.potted = true;
            b.v = { x: 0, z: 0 };
            events.push({ tick: tick + 1, type: 'ball_potted', ball: b.id, pocket: p });
            recorder.markPotted(b.id, tick + 1);
          }
        }
        // Ball-ball
        for (let i = 0; i < live.length; i++) {
          const a = live[i]!;
          if (a.potted) continue;
          for (let j = i + 1; j < live.length; j++) {
            const b = live[j]!;
            if (b.potted) continue;
            const dx = b.pos.x - a.pos.x;
            const dz = b.pos.z - a.pos.z;
            const dist = Math.hypot(dx, dz);
            const key = `${a.id}:${b.id}`;
            if (dist >= 2 * R || dist === 0) {
              touching.delete(key);
              continue;
            }
            const nx = dx / dist;
            const nz = dz / dist;
            const approach = (a.v.x - b.v.x) * nx + (a.v.z - b.v.z) * nz;
            const overlap = 2 * R - dist;
            a.pos.x -= (nx * overlap) / 2;
            a.pos.z -= (nz * overlap) / 2;
            b.pos.x += (nx * overlap) / 2;
            b.pos.z += (nz * overlap) / 2;
            if (approach <= 0) continue;
            const impulse = ((1 + BALL_E) / 2) * approach;
            a.v.x -= impulse * nx;
            a.v.z -= impulse * nz;
            b.v.x += impulse * nx;
            b.v.z += impulse * nz;
            if (!touching.has(key)) {
              touching.add(key);
              events.push({
                tick: tick + 1,
                type: 'ball_collision',
                a: a.id,
                b: b.id,
                speed: approach,
              });
            }
            if ((a.id === 0 || b.id === 0) && !cueHitSomething) {
              // Follow / draw: the cue ball keeps (or reverses) part of its original direction.
              cueHitSomething = true;
              const c = a.id === 0 ? a : b;
              c.v.x += dirX * follow * 0.45 * approach;
              c.v.z += dirZ * follow * 0.45 * approach;
            }
          }
        }
        // Cushions (the rectangle; the pockets were checked first)
        for (const b of live) {
          if (b.potted) continue;
          let hit = 0;
          if (b.pos.x > W / 2 - R && b.v.x > 0) {
            b.pos.x = W / 2 - R;
            hit = Math.abs(b.v.x);
            b.v.x *= -CUSHION_E;
          } else if (b.pos.x < -W / 2 + R && b.v.x < 0) {
            b.pos.x = -W / 2 + R;
            hit = Math.abs(b.v.x);
            b.v.x *= -CUSHION_E;
          }
          if (b.pos.z > H / 2 - R && b.v.z > 0) {
            b.pos.z = H / 2 - R;
            hit = Math.max(hit, Math.abs(b.v.z));
            b.v.z *= -CUSHION_E;
          } else if (b.pos.z < -H / 2 + R && b.v.z < 0) {
            b.pos.z = -H / 2 + R;
            hit = Math.max(hit, Math.abs(b.v.z));
            b.v.z *= -CUSHION_E;
          }
          if (hit > 0) {
            events.push({ tick: tick + 1, type: 'cushion_hit', ball: b.id, speed: hit });
            if (b.id === 0 && english !== 0) {
              // Side spin bends the rebound a little, only on the first cushion.
              const speed = Math.hypot(b.v.x, b.v.z);
              b.v.x += (-b.v.z / (speed || 1)) * english * 0.25 * speed;
              b.v.z += (b.v.x / (speed || 1)) * english * 0.25 * speed;
              english = 0;
            }
          }
        }
      }
      recorder.record(live.map((b) => b.pos));
      if (live.every((b) => b.potted || (b.v.x === 0 && b.v.z === 0))) {
        tick++;
        break;
      }
    }
    for (const b of live) {
      b.v = { x: 0, z: 0 };
      b.r = { x: 0, z: 0 };
      b.sw = 0;
    }
    const endTick = tick + 12;
    events.push({ tick: endTick, type: 'shot_ended' });
    next.tick = state.tick + endTick;
    return { events, finalState: next, trajectory: recorder.finish() };
  }
}
