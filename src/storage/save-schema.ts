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

export const CURRENT_SCHEMA_VERSION = 2;

const vec2 = z.object({ x: z.number().finite(), z: z.number().finite() });

const ballState = z.object({
  id: z.number().int().min(0).max(31),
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

export const engineSnapshotSchema = z.object({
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
  shotCount: z.number().int().nonnegative(),
});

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
