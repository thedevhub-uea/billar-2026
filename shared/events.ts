/**
 * Events published on the game event bus (docs/05-arquitectura-y-contratos.md, section 4).
 *
 * Render, audio, effects and UI only *listen*; they never change game state directly.
 * Each key is the event name and its value is the payload type.
 */
import type { GamePhase } from './phases';
import type { BallId, FoulType, RunState, ScoreBreakdown, ShotInput, Streak } from './types';

export interface GameEventMap {
  // Engine lifecycle
  phase_changed: { from: GamePhase; to: GamePhase };
  game_loaded: { phase: GamePhase };
  save_failed: { reason: string };
  save_recovered: { reason: 'corrupt' | 'unknown_version' };

  // Shot
  shot_started: { shot: ShotInput; by: 'player' | 'cpu' };
  ball_collision: { tick: number; a: BallId; b: BallId; speed: number };
  cushion_hit: { tick: number; ball: BallId; speed: number };
  ball_potted: { tick: number; ball: BallId; pocket: number };
  pocket_rattle: { tick: number; ball: BallId; pocket: number };
  shot_ended: { tick: number };

  // Scoring
  score_computed: ScoreBreakdown;
  streak_changed: Streak;
  combo_detected: { n: number };
  chaos_clear: Record<string, never>;
  table_cleared: Record<string, never>;
  foul: { type: FoulType };

  // Run
  round_won: { round: number; score: number; target: number };
  round_lost: { round: number; score: number; target: number };
  coins_changed: { coins: number; delta: number };
  run_updated: RunState;

  // Presentation
  slowmo: { phase: 'start' | 'end'; factor: number };
}

export type GameEventName = keyof GameEventMap;
