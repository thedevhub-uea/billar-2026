/**
 * Shape of the saved data, checked with zod every time something is loaded or imported.
 *
 * CHANGING THE SAVE FORMAT:
 *   1. Bump CURRENT_SCHEMA_VERSION.
 *   2. Add a migration in ./migrations.ts from the old version to the new one.
 *   3. Update the schema below and add a test with an old save in tests/storage.
 */
import { z } from 'zod';
import { PHASES, RESUMABLE_PHASES } from '@shared';

export const CURRENT_SCHEMA_VERSION = 3;

const vec2 = z.object({ x: z.number().finite(), z: z.number().finite() });

const ballState = z.object({
  id: z.number().int().min(0).max(15),
  pos: vec2,
  v: vec2,
  r: vec2,
  sw: z.number().finite(),
  potted: z.boolean(),
  special: z.string().optional(),
});

const tableGeometry = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  ballRadius: z.number().positive(),
  cushions: z.array(z.array(vec2)),
  pockets: z.array(z.object({ center: vec2, radius: z.number().positive() })),
});

const physicsState = z.object({
  tick: z.number().int().nonnegative(),
  balls: z.array(ballState).min(1),
  table: tableGeometry,
  engineVersion: z.string(),
});

const runState = z.object({
  seed: z.string(),
  round: z.number().int().positive(),
  shotsLeft: z.number().int().nonnegative(),
  score: z.number().finite(),
  target: z.number().finite(),
  coins: z.number().int().nonnegative(),
  streak: z.object({ last: z.number().int().nullable(), k: z.number().nonnegative() }),
  amulets: z.array(z.string()),
  cards: z.array(z.string()),
  rackSpecials: z.record(z.string(), z.string()),
});

const shooter = z.enum(['player', 'cpu']);
const eightBallRulesState = z.object({
  groups: z.object({
    player: z.enum(['solids', 'stripes']).nullable(),
    cpu: z.enum(['solids', 'stripes']).nullable(),
  }),
});

const count = z.number().int().nonnegative();
const streak = z.object({ last: count.nullable(), k: count });
const factors = z.array(z.object({ source: z.string(), value: z.number() }));
const foul = z.enum([
  'scratch',
  'no_contact',
  'wrong_ball_first',
  'no_cushion_after_contact',
  'ball_off_table',
]);
const breakdown = z.object({
  perBall: z.array(
    z.object({
      ball: count,
      base: z.number(),
      basePoints: z.number(),
      cushions: count,
      orderFactor: z.number(),
      factorApplied: z.boolean(),
      pointsAwarded: z.number(),
    }),
  ),
  simultaneous: count,
  abilityMultipliers: factors,
  chaosClear: z.boolean(),
  total: z.number(),
  pottedCount: count,
  streak: z.object({ before: streak, after: streak, continuations: count }),
  multipliers: z.object({ cards: factors, amulets: factors, specialBalls: factors }),
  chaosClearMultiplier: z.number(),
  subtotal: z.number(),
  scoringSuppressedByFoul: z.boolean(),
  suppressionReason: foul.optional(),
});
const side = z.object({
  score: count,
  shots: count,
  fouls: count,
  pots: count,
  bestCombo: count.optional(),
  bestStreak: count.optional(),
  streak,
  breakdown: breakdown.nullable(),
});
const snapshotFor = (human: boolean) =>
  z
    .object({
      variant: z.enum(['eight', 'nine']),
      style: z.enum(['classic', 'chaos']),
      isBreak: z.boolean(),
      sides: z.object({ player: side, cpu: side }),
      last: z
        .object({
          shooter,
          foul: foul.nullable(),
          pots: z.array(count),
        })
        .nullable(),
      mode: z.enum(['run', 'duel']),
      cpuLevel: z.enum(['easy', 'normal', 'hard']),
      seed: z.string(),
      phase: z
        .enum(PHASES)
        .refine((p) => RESUMABLE_PHASES.includes(p), { message: 'phase is not resumable' }),
      turn: shooter,
      ballInHand: z.boolean(),
      physics: physicsState,
      rulesState: eightBallRulesState,
      run: runState.nullable(),
      winner: shooter.nullable(),
      shotCount: count,
    })
    .refine((g) => {
      const ids = new Set(g.physics.balls.map((b) => b.id));
      const groups = g.rulesState.groups;
      if (
        !ids.has(0) ||
        ids.size !== g.physics.balls.length ||
        [...ids].some((id) => id > (g.variant === 'nine' ? 9 : 15))
      )
        return false;
      if (
        (g.mode === 'run') !== !!g.run ||
        (g.run && (g.turn !== 'player' || g.run.round > 20 || g.style !== 'classic'))
      )
        return false;
      if ((g.phase === 'placing' && !g.ballInHand) || (g.phase === 'aiming' && g.ballInHand))
        return false;
      if (human) {
        if (
          g.mode !== 'duel' ||
          !['aiming', 'placing', 'game_over'].includes(g.phase) ||
          g.shotCount !== g.sides.player.shots + g.sides.cpu.shots
        )
          return false;
      } else if (g.phase !== 'game_over' && (g.turn === 'cpu') !== (g.phase === 'cpu_turn'))
        return false;
      const active = ['aiming', 'placing', 'cpu_turn', 'round_intro'].includes(g.phase);
      if (active && (!g.physics.balls.some((b) => b.id && !b.potted) || g.run?.shotsLeft === 0))
        return false;
      if (active && !g.ballInHand && g.physics.balls.find((b) => b.id === 0)?.potted) return false;
      if (
        g.style === 'chaos' &&
        active &&
        g.sides.player.shots - g.sides.cpu.shots !== (g.turn === 'cpu' ? 1 : 0)
      )
        return false;
      if (g.mode === 'duel' && ['round_end', 'reward', 'shop'].includes(g.phase)) return false;
      if (
        (groups.cpu === null) !== (groups.player === null) ||
        (groups.cpu && (groups.player === groups.cpu || g.variant !== 'eight'))
      )
        return false;
      if (
        g.mode === 'duel' &&
        g.style === 'classic' &&
        g.phase !== 'game_over' &&
        !g.physics.balls.some((b) => b.id === (g.variant === 'eight' ? 8 : 9) && !b.potted)
      )
        return false;
      return true;
    }, 'Incompatible game, rack or phase');

export const engineSnapshotSchema = snapshotFor(false);
export const humanSnapshotSchema = snapshotFor(true);

/** Long-term progress that survives between runs. */
export const profileSchema = z.object({
  bestRound: z.number().int().nonnegative(),
  runsPlayed: z.number().int().nonnegative(),
  unlocks: z.array(z.string()),
  /** Free-form settings owned by the UI group (volume, reduced motion...). */
  settings: z.record(z.string(), z.unknown()),
});

export const saveDataSchema = z.object({
  savedAt: z.string(),
  game: engineSnapshotSchema.nullable(),
  profile: profileSchema,
});

export const saveEnvelopeSchema = z.object({
  schemaVersion: z.number().int().nonnegative(),
  engineVersion: z.string(),
  revision: z.number().int().nonnegative(),
  data: z.unknown(),
});

export type SaveData = z.infer<typeof saveDataSchema>;
export type Profile = z.infer<typeof profileSchema>;

export function emptyProfile(): Profile {
  return { bestRound: 0, runsPlayed: 0, unlocks: [], settings: {} };
}
