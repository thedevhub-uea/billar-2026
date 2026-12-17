/**
 * Turns raw sandbox contacts into player-facing feedback moments.
 *
 * Pure TypeScript: it only reads plain contact records, so it can be tested in Node and
 * later fed from the game bus as well. It never changes the simulation.
 */
import type { FoulType } from '@shared';

export type ContactKind = 'cue' | 'ball' | 'rail' | 'lip' | 'net' | 'drop' | 'floor' | 'bed';

export interface Contact {
  kind: ContactKind;
  /** Ball that produced the contact (0 = cue ball). */
  id: number;
  pocket?: number;
  /** Simulation time in seconds. */
  time: number;
}

export type Feedback =
  | { type: 'shot'; power: number }
  /**
   * `step` counts the object balls potted so far in this shot, starting at 0.
   * `points` and `multiplier` are a sandbox preview of docs/04 section 3.3; the game's
   * real score comes from the ScoringPort (group 3).
   */
  | {
      type: 'potted';
      ball: number;
      pocket: number;
      step: number;
      points: number;
      multiplier: number;
    }
  | { type: 'scratch'; pocket: number }
  /** Game only: the ball has dropped (ring, sparks, note); its score label comes later. */
  | { type: 'pocket'; ball: number; pocket: number; step: number }
  /** Game only: real score from `score_computed`, shown at the ball's pocket. */
  | {
      type: 'score';
      ball: number;
      pocket: number;
      step: number;
      points: number;
      multiplier: number;
    }
  | { type: 'foul'; foul: FoulType }
  | { type: 'chaos' }
  | { type: 'almost'; ball: number; pocket: number }
  | { type: 'combo'; n: number }
  | { type: 'cleared' };

/** A lip touch counts as "almost" if the ball has not dropped this long after it. */
export const ALMOST_WINDOW = 0.6;

/** Points for one potted ball: (100 + 25 × cushions, max 4) × (1 + 0.2 × streak). */
export function previewBallPoints(cushions: number, streak: number): number {
  const c = Math.min(4, Math.max(0, Math.floor(cushions)));
  return Math.round((100 + 25 * c) * (1 + 0.2 * Math.max(0, streak)));
}

export class ShotTracker {
  private active = false;
  private pottedThisShot = 0;
  private readonly dropped = new Set<number>();
  private readonly lips = new Map<number, { pocket: number; time: number }>();
  private readonly cushions = new Map<number, number>();
  /** Number order streak, kept between shots and broken by a scratch (docs/04). */
  private lastBall: number | null = null;
  private streak = 0;

  /** Feed one contact; returns the feedback it causes right now. */
  contact(c: Contact, cuePower = 1): Feedback[] {
    const out: Feedback[] = [];
    if (c.kind === 'cue' && !this.active) {
      this.active = true;
      this.pottedThisShot = 0;
      this.dropped.clear();
      this.lips.clear();
      this.cushions.clear();
      out.push({ type: 'shot', power: cuePower });
    } else if (c.kind === 'rail' && c.id > 0 && this.active) {
      this.cushions.set(c.id, (this.cushions.get(c.id) ?? 0) + 1);
    } else if (c.kind === 'drop' && c.pocket !== undefined && !this.dropped.has(c.id)) {
      this.dropped.add(c.id);
      this.lips.delete(c.id);
      if (c.id === 0) {
        this.lastBall = null;
        this.streak = 0;
        out.push({ type: 'scratch', pocket: c.pocket });
      } else {
        this.streak = this.lastBall !== null && c.id === this.lastBall + 1 ? this.streak + 1 : 0;
        this.lastBall = c.id;
        const step = this.pottedThisShot++;
        const points = previewBallPoints(this.cushions.get(c.id) ?? 0, this.streak);
        out.push({
          type: 'potted',
          ball: c.id,
          pocket: c.pocket,
          step,
          points,
          multiplier: step + 1,
        });
      }
    } else if (c.kind === 'lip' && c.pocket !== undefined && !this.dropped.has(c.id)) {
      if (!this.lips.has(c.id)) this.lips.set(c.id, { pocket: c.pocket, time: c.time });
    }
    return out;
  }

  /**
   * Call once per frame. `resting` is true when the table is ready for the next shot and
   * `ballsLeft` counts object balls still on the table.
   */
  update(time: number, resting: boolean, ballsLeft: number): Feedback[] {
    const out: Feedback[] = [];
    for (const [ball, lip] of this.lips) {
      if (time - lip.time >= ALMOST_WINDOW || resting) {
        this.lips.delete(ball);
        out.push({ type: 'almost', ball, pocket: lip.pocket });
      }
    }
    if (this.active && resting) {
      this.active = false;
      if (this.pottedThisShot >= 2) out.push({ type: 'combo', n: this.pottedThisShot });
      if (this.pottedThisShot > 0 && ballsLeft === 0) out.push({ type: 'cleared' });
    }
    return out;
  }

  /** Forget the current shot (scenario reload, replay). */
  reset(): void {
    this.active = false;
    this.pottedThisShot = 0;
    this.dropped.clear();
    this.lips.clear();
    this.cushions.clear();
    this.lastBall = null;
    this.streak = 0;
  }
}
