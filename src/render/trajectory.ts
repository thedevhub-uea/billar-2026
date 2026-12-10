/**
 * Reading (and recording) ball trajectories. Pure TypeScript: no Three.js, no DOM.
 *
 * `TrajectoryRecorder` is what a physics implementation can use to fill
 * `ShotResult.trajectory` while it simulates (see contracts.ts).
 */
import type { BallId } from '@shared';
import type { BallPose, BallTrajectory } from './contracts';

/**
 * Writes into `out` the position of every ball at a (fractional) tick, interpolating
 * linearly between samples. `out` is reused between frames to avoid garbage.
 */
export function sampleTrajectory(traj: BallTrajectory, tick: number, out: BallPose[]): void {
  const count = traj.ballIds.length;
  out.length = count;
  const last = Math.max(0, traj.sampleCount - 1);
  const s = Math.min(Math.max((tick - traj.startTick) / traj.step, 0), last);
  const i0 = Math.floor(s);
  const i1 = Math.min(i0 + 1, last);
  const t = s - i0;
  const p = traj.positions;
  for (let i = 0; i < count; i++) {
    const a = (i0 * count + i) * 2;
    const b = (i1 * count + i) * 2;
    const ax = p[a] ?? 0;
    const az = p[a + 1] ?? 0;
    const pose = out[i] ?? { id: 0, x: 0, z: 0, potted: false };
    pose.id = traj.ballIds[i] ?? 0;
    pose.x = ax + ((p[b] ?? ax) - ax) * t;
    pose.z = az + ((p[b + 1] ?? az) - az) * t;
    pose.potted = tick >= (traj.pottedAtTick[i] ?? Number.POSITIVE_INFINITY);
    out[i] = pose;
  }
}

/** Records positions while simulating and builds a `BallTrajectory` at the end. */
export class TrajectoryRecorder {
  private readonly chunks: number[] = [];
  private readonly potted: number[];
  private samples = 0;

  constructor(
    private readonly ballIds: readonly BallId[],
    private readonly startTick = 0,
    private readonly step = 1,
  ) {
    this.potted = ballIds.map(() => Number.POSITIVE_INFINITY);
  }

  /** Call once every `step` ticks with the current positions (same order as `ballIds`). */
  record(positions: readonly { x: number; z: number }[]): void {
    for (let i = 0; i < this.ballIds.length; i++) {
      const pos = positions[i];
      this.chunks.push(pos?.x ?? 0, pos?.z ?? 0);
    }
    this.samples++;
  }

  markPotted(id: BallId, tick: number): void {
    const i = this.ballIds.indexOf(id);
    if (i >= 0 && tick < (this.potted[i] ?? Number.POSITIVE_INFINITY)) this.potted[i] = tick;
  }

  finish(): BallTrajectory {
    return {
      startTick: this.startTick,
      step: this.step,
      ballIds: [...this.ballIds],
      sampleCount: this.samples,
      positions: Float32Array.from(this.chunks),
      pottedAtTick: [...this.potted],
    };
  }
}
