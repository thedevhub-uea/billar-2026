/**
 * FrameSource: turns the game state into a `TableFrame` once per frame.
 *
 * It only reads. Ball positions are COPIED into poses owned by the renderer, so nothing in
 * graphics ever holds (or could change) a reference to the physics balls.
 *
 * - Outside a shot: the current table (`game.table`).
 * - During playback: the trajectory sampled at the playback tick when physics provides one;
 *   otherwise the state before the shot (balls jump to the result when playback ends).
 */
import type { BallPose, DeepReadonly, GameView, TableFrame } from './contracts';
import type { PhysicsState } from '@shared';
import { sampleTrajectory } from './trajectory';

export class FrameSource {
  private readonly poses: BallPose[] = [];
  private frame: TableFrame | null = null;

  constructor(private readonly game: GameView) {}

  /** Reads the game and returns this frame's snapshot, or null when there is no table. */
  read(): TableFrame | null {
    const table = this.game.table;
    if (!table) {
      this.frame = null;
      return null;
    }
    const playback = this.game.phase === 'playback' ? this.game.currentPlayback : null;
    if (playback?.result.trajectory) {
      sampleTrajectory(playback.result.trajectory, playback.tick, this.poses);
    } else {
      copyBalls(playback ? playback.before : table, this.poses);
    }
    this.frame = { table: table.table, balls: this.poses, moving: playback !== null };
    return this.frame;
  }

  /** Last frame returned by `read()`. */
  get current(): TableFrame | null {
    return this.frame;
  }

  /** Pose of one ball in the last frame (cue ball = 0). */
  ball(id: number): Readonly<BallPose> | undefined {
    return this.frame?.balls.find((b) => b.id === id);
  }
}

function copyBalls(state: DeepReadonly<PhysicsState>, out: BallPose[]): void {
  out.length = state.balls.length;
  state.balls.forEach((ball, i) => {
    const pose = out[i] ?? { id: 0, x: 0, z: 0, potted: false };
    pose.id = ball.id;
    pose.x = ball.pos.x;
    pose.z = ball.pos.z;
    pose.potted = ball.potted;
    out[i] = pose;
  });
}
