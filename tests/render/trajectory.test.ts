import { describe, expect, it } from 'vitest';
import type { BallPose } from '../../src/render/contracts';
import { TrajectoryRecorder, sampleTrajectory } from '../../src/render/trajectory';

function twoBallsMovingRight() {
  const rec = new TrajectoryRecorder([0, 1], 0, 2);
  // Sample every 2 ticks: ball 0 moves +0.1 per sample, ball 1 stays still.
  for (let s = 0; s < 4; s++) {
    rec.record([
      { x: s * 0.1, z: 0 },
      { x: 1, z: 0.5 },
    ]);
  }
  rec.markPotted(1, 5);
  return rec.finish();
}

describe('sampleTrajectory', () => {
  it('interpolates between samples', () => {
    const traj = twoBallsMovingRight();
    const out: BallPose[] = [];
    sampleTrajectory(traj, 3, out); // halfway between sample 1 (tick 2) and 2 (tick 4)
    expect(out[0]?.id).toBe(0);
    expect(out[0]?.x).toBeCloseTo(0.15, 6);
    expect(out[1]).toMatchObject({ id: 1, x: 1, z: 0.5, potted: false });
  });

  it('marks a ball potted from its potted tick on', () => {
    const traj = twoBallsMovingRight();
    const out: BallPose[] = [];
    sampleTrajectory(traj, 4.9, out);
    expect(out[1]?.potted).toBe(false);
    sampleTrajectory(traj, 5, out);
    expect(out[1]?.potted).toBe(true);
  });

  it('clamps before the first and after the last sample', () => {
    const traj = twoBallsMovingRight();
    const out: BallPose[] = [];
    sampleTrajectory(traj, -10, out);
    expect(out[0]?.x).toBe(0);
    sampleTrajectory(traj, 1000, out);
    expect(out[0]?.x).toBeCloseTo(0.3, 6);
  });

  it('reuses the output objects between frames', () => {
    const traj = twoBallsMovingRight();
    const out: BallPose[] = [];
    sampleTrajectory(traj, 1, out);
    const first = out[0];
    sampleTrajectory(traj, 2, out);
    expect(out[0]).toBe(first);
  });
});
