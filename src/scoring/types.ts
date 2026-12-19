import type { FoulType, ScoreBreakdown, Streak } from '@shared';

export interface MultiplierEntry {
  source: string;
  value: number;
}

export type ScoredBall = ScoreBreakdown['perBall'][number] & {
  basePoints: number;
  pointsAwarded: number;
  factorApplied: boolean;
};

export interface DetailedScoreBreakdown extends ScoreBreakdown {
  perBall: ScoredBall[];
  pottedCount: number;
  streak: { before: Streak; continuations: number; after: Streak };
  multipliers: {
    cards: MultiplierEntry[];
    amulets: MultiplierEntry[];
    specialBalls: MultiplierEntry[];
  };
  chaosClearMultiplier: number;
  subtotal: number;
  scoringSuppressedByFoul: boolean;
  suppressionReason?: FoulType;
}
