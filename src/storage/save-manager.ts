/**
 * SaveManager: stores the game in the browser and loads it back safely.
 *
 * Guarantees:
 *  - Every save is wrapped in a SaveEnvelope with schemaVersion + engineVersion + revision.
 *  - Old saves are migrated step by step (./migrations.ts).
 *  - A damaged save never breaks the game: it is copied aside ("quarantine") and the game
 *    falls back to the previous good save, or starts fresh.
 *  - A save written by a NEWER version of the game is never overwritten silently: it is
 *    copied aside first.
 */
import { ENGINE_VERSION, type SaveEnvelope } from '@shared';
import type { EngineSnapshot } from '../engine/game-engine';
import type { KeyValueStore } from './key-value-store';
import { MIGRATIONS, migrate, type MigrationTable } from './migrations';
import {
  CURRENT_SCHEMA_VERSION,
  emptyProfile,
  saveDataSchema,
  saveEnvelopeSchema,
  type Profile,
  type SaveData,
} from './save-schema';

export const DEFAULT_SAVE_KEY = 'pocket-chaos:save';
const MAX_QUARANTINED = 3;

export type ParseFailure = 'corrupt' | 'too_new';

export type ParseResult =
  | { ok: true; envelope: SaveEnvelope<SaveData>; migratedFrom: number | null }
  | { ok: false; reason: ParseFailure; detail: string };

export type LoadResult =
  | { status: 'empty' }
  | {
      status: 'ok';
      data: SaveData;
      /** Set when the save was written by an older schema and has been upgraded. */
      migratedFrom: number | null;
      /** True when the main save was damaged and the previous one was used instead. */
      fromBackup: boolean;
    }
  | { status: 'recovered'; reason: ParseFailure; data: SaveData };

export class ImportError extends Error {
  constructor(
    message: string,
    public readonly reason: ParseFailure | 'invalid_json',
  ) {
    super(message);
    this.name = 'ImportError';
  }
}

export interface SaveManagerOptions {
  store: KeyValueStore;
  key?: string;
  schemaVersion?: number;
  engineVersion?: string;
  migrations?: MigrationTable;
  now?: () => Date;
}

type SaveListener = (envelope: SaveEnvelope<SaveData>) => void;

export class SaveManager {
  private readonly store: KeyValueStore;
  private readonly key: string;
  private readonly schemaVersion: number;
  private readonly engineVersion: string;
  private readonly migrations: MigrationTable;
  private readonly now: () => Date;

  private current: SaveEnvelope<SaveData> | null = null;
  private readonly listeners = new Set<SaveListener>();
  /** Writes are chained so they always land in order, even if called without await. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(options: SaveManagerOptions) {
    this.store = options.store;
    this.key = options.key ?? DEFAULT_SAVE_KEY;
    this.schemaVersion = options.schemaVersion ?? CURRENT_SCHEMA_VERSION;
    this.engineVersion = options.engineVersion ?? ENGINE_VERSION;
    this.migrations = options.migrations ?? MIGRATIONS;
    this.now = options.now ?? (() => new Date());
  }

  get data(): SaveData | null {
    return this.current ? structuredClone(this.current.data) : null;
  }

  get envelope(): SaveEnvelope<SaveData> | null {
    return this.current ? structuredClone(this.current) : null;
  }

  get revision(): number {
    return this.current?.revision ?? 0;
  }

  get profile(): Profile {
    return structuredClone(this.current?.data.profile ?? emptyProfile());
  }

  onSaved(listener: SaveListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ------------------------------------------------------------------ parsing

  /** Turns raw text into a valid, migrated envelope, or explains why it cannot. */
  parse(raw: string): ParseResult {
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return { ok: false, reason: 'corrupt', detail: 'not valid JSON' };
    }

    const envelope = saveEnvelopeSchema.safeParse(json);
    if (!envelope.success) {
      return { ok: false, reason: 'corrupt', detail: `bad envelope: ${envelope.error.message}` };
    }
    const { schemaVersion, engineVersion, revision } = envelope.data;
    if (schemaVersion > this.schemaVersion) {
      return {
        ok: false,
        reason: 'too_new',
        detail: `save schema ${schemaVersion} is newer than ${this.schemaVersion}`,
      };
    }

    let migrated: unknown = envelope.data.data;
    try {
      migrated = migrate(migrated, schemaVersion, this.schemaVersion, this.migrations);
    } catch (error) {
      return { ok: false, reason: 'corrupt', detail: (error as Error).message };
    }

    const data = saveDataSchema.safeParse(migrated);
    if (!data.success) {
      return { ok: false, reason: 'corrupt', detail: `bad data: ${data.error.message}` };
    }
    return {
      ok: true,
      envelope: { schemaVersion: this.schemaVersion, engineVersion, revision, data: data.data },
      migratedFrom: schemaVersion < this.schemaVersion ? schemaVersion : null,
    };
  }

  // ------------------------------------------------------------------ load

  async load(): Promise<LoadResult> {
    const raw = await this.store.get(this.key);
    if (raw === null) {
      this.current = null;
      return { status: 'empty' };
    }

    const main = this.parse(raw);
    if (main.ok) {
      this.current = main.envelope;
      // Write the upgraded version back so the migration only runs once.
      if (main.migratedFrom !== null) await this.write(main.envelope);
      return { status: 'ok', data: this.data!, migratedFrom: main.migratedFrom, fromBackup: false };
    }

    console.warn(`[SaveManager] main save unusable (${main.detail})`);
    await this.quarantine(raw);

    const prevRaw = await this.store.get(`${this.key}:prev`);
    const prev = prevRaw === null ? null : this.parse(prevRaw);
    if (prev?.ok) {
      this.current = prev.envelope;
      await this.write(this.current);
      return { status: 'ok', data: this.data!, migratedFrom: prev.migratedFrom, fromBackup: true };
    }

    // Nothing usable: start fresh. The damaged data stays in quarantine.
    this.current = this.makeEnvelope(
      { savedAt: this.now().toISOString(), game: null, profile: emptyProfile() },
      0,
    );
    return { status: 'recovered', reason: main.reason, data: this.data! };
  }

  // ------------------------------------------------------------------ save

  /** Saves the current game and/or profile. Fields left out keep their previous value. */
  save(patch: {
    game?: EngineSnapshot | null;
    profile?: Profile;
  }): Promise<SaveEnvelope<SaveData>> {
    return this.enqueue(async () => {
      const previous = this.current?.data;
      const data: SaveData = {
        savedAt: this.now().toISOString(),
        game: patch.game !== undefined ? patch.game : (previous?.game ?? null),
        profile: patch.profile ?? previous?.profile ?? emptyProfile(),
      };
      // Validate before writing: a bug elsewhere must not produce an unloadable save.
      const checked = saveDataSchema.parse(data);
      const envelope = this.makeEnvelope(checked, this.revision + 1);
      await this.write(envelope);
      this.current = envelope;
      this.notify(envelope);
      return structuredClone(envelope);
    });
  }

  updateProfile(change: (profile: Profile) => Profile): Promise<SaveEnvelope<SaveData>> {
    return this.save({ profile: change(this.profile) });
  }

  clearGame(): Promise<SaveEnvelope<SaveData>> {
    return this.save({ game: null });
  }

  /** Deletes everything (e.g. "reset progress" in settings or after deleting the account). */
  async wipe(): Promise<void> {
    await this.enqueue(async () => {
      await this.store.remove(this.key);
      await this.store.remove(`${this.key}:prev`);
      this.current = null;
    });
  }

  // ------------------------------------------------------------------ import / export / sync

  exportJson(): string {
    if (!this.current) throw new Error('Nothing to export');
    return JSON.stringify(this.current, null, 2);
  }

  /** Imports a JSON file (RF-22). Throws ImportError if it is invalid. */
  async importJson(text: string): Promise<SaveData> {
    const parsed = this.parse(text);
    if (!parsed.ok) {
      const reason = parsed.reason;
      throw new ImportError(`Cannot import save: ${parsed.detail}`, reason);
    }
    return this.adopt(parsed.envelope);
  }

  /** Replaces local data with data coming from outside (import or server sync). */
  adopt(envelope: SaveEnvelope<SaveData>): Promise<SaveData> {
    return this.enqueue(async () => {
      const next = this.makeEnvelope(envelope.data, Math.max(this.revision, envelope.revision) + 1);
      await this.write(next);
      this.current = next;
      this.notify(next);
      return structuredClone(next.data);
    });
  }

  // ------------------------------------------------------------------ internals

  private makeEnvelope(data: SaveData, revision: number): SaveEnvelope<SaveData> {
    return {
      schemaVersion: this.schemaVersion,
      engineVersion: this.engineVersion,
      revision,
      data: structuredClone(data),
    };
  }

  /** Keeps the previous save as `:prev` so a write cut in half can be recovered. */
  private async write(envelope: SaveEnvelope<SaveData>): Promise<void> {
    const old = await this.store.get(this.key);
    if (old !== null && this.parse(old).ok) await this.store.set(`${this.key}:prev`, old);
    await this.store.set(this.key, JSON.stringify(envelope));
  }

  private async quarantine(raw: string): Promise<void> {
    const prefix = `${this.key}:quarantine:`;
    try {
      await this.store.set(`${prefix}${this.now().getTime()}`, raw);
      const keys = (await this.store.keys(prefix)).sort();
      for (const old of keys.slice(0, Math.max(0, keys.length - MAX_QUARANTINED))) {
        await this.store.remove(old);
      }
    } catch (error) {
      console.warn('[SaveManager] could not quarantine damaged save', error);
    }
  }

  private notify(envelope: SaveEnvelope<SaveData>): void {
    for (const listener of this.listeners) {
      try {
        listener(structuredClone(envelope));
      } catch (error) {
        console.error('[SaveManager] onSaved listener failed', error);
      }
    }
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task, task);
    this.queue = result.catch(() => undefined);
    return result;
  }
}
