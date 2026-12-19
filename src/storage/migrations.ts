/**
 * Save migrations. `MIGRATIONS[n]` turns data of schema version n into version n+1.
 *
 * Example for the day the format changes to version 2:
 *
 *   export const MIGRATIONS: MigrationTable = {
 *     1: (data) => {
 *       const d = data as { profile: Record<string, unknown> };
 *       return { ...d, profile: { ...d.profile, cosmetics: [] } };  // new field with a default
 *     },
 *   };
 *
 * Migrations receive `unknown` because old data may not match current types.
 * Never delete an old migration: someone may still have a very old save.
 */
import { newMatch } from '../engine/match';
import type { EngineSnapshot } from '../engine/game-engine';
export type Migration = (data: unknown) => unknown;
export type MigrationTable = Readonly<Record<number, Migration>>;

export const MIGRATIONS: MigrationTable = {
  1: (data) => {
    if (typeof data !== 'object' || data === null || !('game' in data)) return data;
    const source = data as { game?: unknown } & Record<string, unknown>;
    if (typeof source.game !== 'object' || source.game === null) return source;
    const game = source.game as Record<string, unknown>;
    if ('rulesState' in game) return source;
    return {
      ...source,
      game: { ...game, rulesState: { groups: { player: null, cpu: null } } },
    };
  },
  2: (data) => {
    const source = data as { game?: EngineSnapshot };
    const game = source?.game;
    if (!game) return data;
    // Historical IGNITE saves retain every ID, including potted balls. Never guess from live counts.
    const ids = new Set(game.physics.balls.map((b) => b.id));
    const full = (last: number) =>
      ids.size === last + 1 &&
      Array.from({ length: last + 1 }, (_, id) => id).every((id) => ids.has(id));
    const variant = full(15) ? 'eight' : full(9) ? 'nine' : null;
    if (!variant) throw new Error('Unrecognised legacy rack');
    const match = newMatch(variant, 'classic');
    return { ...source, game: { ...game, ...match, isBreak: game.shotCount === 0 } };
  },
};

export class MigrationError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'MigrationError';
  }
}

/** Applies every migration from `fromVersion` up to `toVersion`, one step at a time. */
export function migrate(
  data: unknown,
  fromVersion: number,
  toVersion: number,
  table: MigrationTable = MIGRATIONS,
): unknown {
  let current = data;
  for (let v = fromVersion; v < toVersion; v++) {
    const step = table[v];
    if (!step) throw new MigrationError(`No migration from schema ${v} to ${v + 1}`);
    try {
      current = step(current);
    } catch (error) {
      throw new MigrationError(`Migration ${v} -> ${v + 1} failed`, { cause: error });
    }
  }
  return current;
}
