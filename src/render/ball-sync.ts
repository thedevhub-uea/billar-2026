/**
 * BallSync: moves the ball meshes to match a `TableFrame`.
 *
 * It writes only to Three.js objects (render state), never to the frame or to physics.
 * The visual roll is derived from how far each ball moved this frame (rolling without
 * slipping): axis = up x direction, angle = distance / radius.
 */
import { Quaternion, Vector3, type Object3D } from 'three';
import type { BallId } from '@shared';
import type { TableFrame } from './contracts';

/** Balls that jump further than this in one frame were teleported (re-rack, ball in hand). */
const TELEPORT_DISTANCE = 0.25;
/** How long a potted ball takes to sink into the pocket. */
const SINK_SECONDS = 0.18;

interface Tracked {
  ball: Object3D;
  /** Optional object that follows the ball on the felt (blob shadow). */
  shadow?: Object3D;
  lastX: number;
  lastZ: number;
  known: boolean;
  /** Seconds since the ball was potted, or -1 while it is on the table. */
  sinking: number;
}

const axis = new Vector3();
const spin = new Quaternion();

export class BallSync {
  private readonly tracked = new Map<BallId, Tracked>();

  /**
   * @param shadowOffset where the shadow sits relative to the ball, on the table plane
   *   (away from the light, so the balls look lifted off the felt).
   */
  constructor(
    private readonly radius: number,
    private readonly shadowOffset: { x: number; z: number } = { x: 0, z: 0 },
  ) {}

  register(id: BallId, ball: Object3D, shadow?: Object3D): void {
    const entry: Tracked = { ball, lastX: 0, lastZ: 0, known: false, sinking: -1 };
    if (shadow) entry.shadow = shadow;
    this.tracked.set(id, entry);
  }

  clear(): void {
    this.tracked.clear();
  }

  object(id: BallId): Object3D | undefined {
    return this.tracked.get(id)?.ball;
  }

  apply(frame: TableFrame, dt: number): void {
    const r = this.radius;
    const seen = new Set<BallId>();
    for (const pose of frame.balls) {
      const t = this.tracked.get(pose.id);
      if (!t) continue;
      seen.add(pose.id);
      const { ball, shadow } = t;

      if (pose.potted) {
        // Sink and shrink for a moment, then hide.
        t.sinking = t.sinking < 0 ? 0 : t.sinking + dt;
        const k = Math.min(1, t.sinking / SINK_SECONDS);
        const visible = k < 1 && frame.moving && t.known;
        ball.visible = visible;
        if (shadow) shadow.visible = false;
        if (visible) {
          ball.position.set(pose.x, r * (1 - 2 * k), pose.z);
          ball.scale.setScalar(1 - 0.4 * k);
        }
        continue;
      }

      t.sinking = -1;
      ball.visible = true;
      ball.scale.setScalar(1);
      const dx = pose.x - t.lastX;
      const dz = pose.z - t.lastZ;
      const dist = Math.hypot(dx, dz);
      if (t.known && dist > 1e-7 && dist < TELEPORT_DISTANCE) {
        axis.set(dz / dist, 0, -dx / dist);
        spin.setFromAxisAngle(axis, dist / r);
        ball.quaternion.premultiply(spin);
      }
      ball.position.set(pose.x, r, pose.z);
      if (shadow) {
        shadow.visible = true;
        shadow.position.set(
          pose.x + this.shadowOffset.x,
          shadow.position.y,
          pose.z + this.shadowOffset.z,
        );
      }
      t.lastX = pose.x;
      t.lastZ = pose.z;
      t.known = true;
    }
    // Balls missing from the frame (e.g. 9-ball rack) are hidden.
    for (const [id, t] of this.tracked) {
      if (seen.has(id)) continue;
      t.ball.visible = false;
      if (t.shadow) t.shadow.visible = false;
      t.known = false;
    }
  }
}
