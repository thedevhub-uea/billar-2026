import type { FoulType, Streak } from '@shared';
import type { Shooter } from './ports';
import type { DetailedScoreBreakdown } from '../scoring/types';
import type { DuelStyle, Variant } from '../rules/types';

export const CHAOS_SHOTS = 6;

export interface Side {
  shots: number;
  fouls: number;
  pots: number;
  bestCombo?: number;
  bestStreak?: number;
  score: number;
  streak: Streak;
  breakdown: DetailedScoreBreakdown | null;
}

export interface Match {
  variant: Variant;
  style: DuelStyle;
  isBreak: boolean;
  sides: Record<Shooter, Side>;
  last: { shooter: Shooter; foul: FoulType | null; pots: number[] } | null;
}

export function newMatch(variant: Variant, style: DuelStyle): Match {
  const side = (): Side => ({
    shots: 0,
    fouls: 0,
    pots: 0,
    bestCombo: 0,
    bestStreak: 0,
    score: 0,
    streak: { last: null, k: 0 },
    breakdown: null,
  });
  return { variant, style, isBreak: true, sides: { player: side(), cpu: side() }, last: null };
}
