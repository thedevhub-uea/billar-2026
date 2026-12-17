/**
 * Maps game bus events (shared/events.ts) to feedback moments for the real game.
 *
 * Pure TypeScript and listen-only: it keeps a little state per shot (which pocket each
 * ball fell into, pending lip touches) and never changes the game.
 *
 * - `ball_potted` arrives during playback, so the ring, sparks and note play in sync.
 * - The score labels wait for `score_computed`, which carries the real points from the
 *   ScoringPort; it is emitted right after playback ends.
 */
import type { FoulType, ScoreBreakdown } from '@shared';
import type { Feedback } from './shot-tracker';

/** Ticks after a lip touch with no drop before it counts as "almost" (0.6 s at 120 Hz). */
export const ALMOST_TICKS = 72;

/** Points of one ball from the breakdown: (base + 25 × cushions) × order factor. */
export function ballPoints(p: ScoreBreakdown['perBall'][number]): number {
  return Math.round((p.base + 25 * p.cushions) * p.orderFactor);
}

export class BusFeedback {
  private readonly pocketOf = new Map<number, number>();
  private readonly lips = new Map<number, { pocket: number; tick: number }>();
  private step = 0;
  private cleared = false;

  shotStarted(): Feedback[] {
    this.pocketOf.clear();
    this.lips.clear();
    this.step = 0;
    this.cleared = false;
    return [];
  }

  potted(e: { tick: number; ball: number; pocket: number }): Feedback[] {
    const out = this.expireLips(e.tick);
    this.lips.delete(e.ball);
    this.pocketOf.set(e.ball, e.pocket);
    // The cue ball is reported by the rules as a `foul`, so nothing is shown here.
    if (e.ball !== 0)
      out.push({ type: 'pocket', ball: e.ball, pocket: e.pocket, step: this.step++ });
    return out;
  }

  rattle(e: { tick: number; ball: number; pocket: number }): Feedback[] {
    const out = this.expireLips(e.tick);
    if (!this.pocketOf.has(e.ball) && !this.lips.has(e.ball))
      this.lips.set(e.ball, { pocket: e.pocket, tick: e.tick });
    return out;
  }

  /** Any other timed event (collisions, cushions) lets pending lips expire. */
  tick(tick: number): Feedback[] {
    return this.expireLips(tick);
  }

  shotEnded(): Feedback[] {
    return this.expireLips(Number.POSITIVE_INFINITY);
  }

  /** `table_cleared` comes before the score; the celebration waits to see if it is Chaos Clear. */
  tableCleared(): Feedback[] {
    this.cleared = true;
    return [];
  }

  /** Chaos Clear replaces the plain cleared-table celebration. */
  chaosClear(): Feedback[] {
    return [{ type: 'chaos' }];
  }

  score(b: ScoreBreakdown): Feedback[] {
    const many = b.perBall.length > 1;
    const labels: Feedback[] = b.perBall.map((p, i) => ({
      type: 'score' as const,
      ball: p.ball,
      pocket: this.pocketOf.get(p.ball) ?? -1,
      step: i,
      points: ballPoints(p),
      multiplier: many ? i + 1 : 1,
    }));
    if (this.cleared && !b.chaosClear) labels.push({ type: 'cleared' });
    this.cleared = false;
    return labels;
  }

  combo(n: number): Feedback[] {
    return n >= 2 ? [{ type: 'combo', n }] : [];
  }

  foul(foul: FoulType): Feedback[] {
    return [{ type: 'foul', foul }];
  }

  private expireLips(tick: number): Feedback[] {
    const out: Feedback[] = [];
    for (const [ball, lip] of this.lips) {
      if (tick - lip.tick < ALMOST_TICKS) continue;
      this.lips.delete(ball);
      out.push({ type: 'almost', ball, pocket: lip.pocket });
    }
    return out;
  }
}
