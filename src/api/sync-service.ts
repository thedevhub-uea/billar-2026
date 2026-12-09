/**
 * Keeps the local save and the server save in step for a logged-in user.
 *
 * It remembers, per user, which server revision and which local revision were last in sync.
 * With that it can tell what changed since the last sync:
 *
 *   local changed | server changed | action
 *   --------------|----------------|-------------------------------------------
 *        no       |       no       | nothing
 *        yes      |       no       | upload
 *        no       |       yes      | download (another computer played)
 *        yes      |       yes      | conflict: the save with the most recent savedAt wins;
 *                 |                | the losing one is kept as a local backup copy
 */
import type { SaveEnvelope } from '@shared';
import type { KeyValueStore } from '../storage/key-value-store';
import type { SaveManager } from '../storage/save-manager';
import type { SaveData } from '../storage/save-schema';
import { SyncConflictError, type ApiClient, type RemoteSave } from './api-client';

export type SyncOutcome =
  | { action: 'none' }
  | { action: 'uploaded' }
  | { action: 'downloaded'; data: SaveData }
  | { action: 'conflict'; winner: 'local' | 'remote'; data: SaveData }
  | { action: 'skipped'; reason: 'offline' | 'invalid_remote' };

interface SyncMeta {
  serverRevision: number;
  localRevision: number;
}

export class SyncService {
  private username: string | null = null;
  private uploadTimer: ReturnType<typeof setTimeout> | null = null;
  private offSaved: (() => void) | null = null;
  private running: Promise<SyncOutcome> | null = null;

  constructor(
    private readonly api: ApiClient,
    private readonly saves: SaveManager,
    private readonly store: KeyValueStore,
    private readonly options: { uploadDelayMs?: number } = {},
  ) {}

  get user(): string | null {
    return this.username;
  }

  /**
   * Call right after login (or at startup if already logged in).
   * Syncs once and then uploads automatically a few seconds after each local save.
   */
  async start(username: string): Promise<SyncOutcome> {
    this.stop();
    this.username = username;
    this.offSaved = this.saves.onSaved(() => this.scheduleUpload());
    return this.syncNow();
  }

  /** Call on logout. Local data stays in the browser. */
  stop(): void {
    this.offSaved?.();
    this.offSaved = null;
    if (this.uploadTimer) clearTimeout(this.uploadTimer);
    this.uploadTimer = null;
    this.username = null;
  }

  /** Runs one sync. Concurrent calls share the same run. */
  syncNow(): Promise<SyncOutcome> {
    this.running ??= this.doSync().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private scheduleUpload(): void {
    if (!this.username) return;
    if (this.uploadTimer) clearTimeout(this.uploadTimer);
    this.uploadTimer = setTimeout(() => {
      this.uploadTimer = null;
      void this.syncNow().catch((error: unknown) => console.warn('[sync] failed', error));
    }, this.options.uploadDelayMs ?? 3000);
  }

  private async doSync(): Promise<SyncOutcome> {
    if (!this.username) throw new Error('SyncService not started');
    const meta = await this.readMeta();

    let remote: RemoteSave;
    try {
      remote = await this.api.getSave();
    } catch (error) {
      if (error instanceof TypeError) return { action: 'skipped', reason: 'offline' };
      throw error;
    }

    const local = this.saves.envelope;
    const localChanged = local !== null && local.revision !== meta.localRevision;
    const remoteChanged = remote.revision !== meta.serverRevision && remote.envelope !== null;

    if (!localChanged && !remoteChanged) return { action: 'none' };

    if (localChanged && !remoteChanged) {
      return this.upload(local, remote.revision);
    }

    const remoteParsed = this.saves.parse(JSON.stringify(remote.envelope));
    if (!remoteParsed.ok) {
      console.warn('[sync] server save unusable:', remoteParsed.detail);
      // Our local copy is fine: replace the bad server copy with it.
      return local
        ? this.upload(local, remote.revision)
        : { action: 'skipped', reason: 'invalid_remote' };
    }

    if (!localChanged) {
      const data = await this.saves.adopt(remoteParsed.envelope);
      await this.writeMeta({ serverRevision: remote.revision, localRevision: this.saves.revision });
      return { action: 'downloaded', data };
    }

    // Both changed: most recent wins.
    const localTime = Date.parse(local!.data.savedAt);
    const remoteTime = Date.parse(remoteParsed.envelope.data.savedAt);
    if (remoteTime > localTime) {
      await this.backupLocal(local!);
      const data = await this.saves.adopt(remoteParsed.envelope);
      await this.writeMeta({ serverRevision: remote.revision, localRevision: this.saves.revision });
      return { action: 'conflict', winner: 'remote', data };
    }
    await this.upload(local!, remote.revision);
    return { action: 'conflict', winner: 'local', data: local!.data };
  }

  private async upload(local: SaveEnvelope<SaveData>, baseRevision: number): Promise<SyncOutcome> {
    try {
      const result = await this.api.putSave(local, baseRevision);
      await this.writeMeta({ serverRevision: result.revision, localRevision: local.revision });
      return { action: 'uploaded' };
    } catch (error) {
      if (error instanceof SyncConflictError) {
        // Someone uploaded between our GET and PUT: mark remote as changed and retry once.
        await this.writeMeta({ ...(await this.readMeta()), serverRevision: -1 });
        return this.doSync();
      }
      throw error;
    }
  }

  private metaKey(): string {
    return `pocket-chaos:sync:${this.username}`;
  }

  private async readMeta(): Promise<SyncMeta> {
    const raw = await this.store.get(this.metaKey());
    if (!raw) return { serverRevision: 0, localRevision: -1 };
    try {
      return JSON.parse(raw) as SyncMeta;
    } catch {
      return { serverRevision: 0, localRevision: -1 };
    }
  }

  private writeMeta(meta: SyncMeta): Promise<void> {
    return this.store.set(this.metaKey(), JSON.stringify(meta));
  }

  private async backupLocal(local: SaveEnvelope<SaveData>): Promise<void> {
    await this.store.set(`pocket-chaos:sync-backup:${this.username}`, JSON.stringify(local));
  }
}
