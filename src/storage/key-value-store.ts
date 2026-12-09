/**
 * Minimal async key/value storage. Async on purpose: today it is backed by localStorage,
 * but it can be swapped for IndexedDB (Dexie) without touching SaveManager.
 */
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

export class StorageUnavailableError extends Error {
  constructor(cause: unknown) {
    super('Browser storage is not available (private mode, quota exceeded or disabled)');
    this.name = 'StorageUnavailableError';
    this.cause = cause;
  }
}

/** localStorage wrapper that turns browser exceptions into StorageUnavailableError. */
export class LocalStorageStore implements KeyValueStore {
  constructor(private readonly storage: Storage = globalThis.localStorage) {}

  async get(key: string): Promise<string | null> {
    try {
      return this.storage.getItem(key);
    } catch (error) {
      throw new StorageUnavailableError(error);
    }
  }

  async set(key: string, value: string): Promise<void> {
    try {
      this.storage.setItem(key, value);
    } catch (error) {
      throw new StorageUnavailableError(error);
    }
  }

  async remove(key: string): Promise<void> {
    try {
      this.storage.removeItem(key);
    } catch (error) {
      throw new StorageUnavailableError(error);
    }
  }

  async keys(prefix: string): Promise<string[]> {
    const result: string[] = [];
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (key?.startsWith(prefix)) result.push(key);
    }
    return result;
  }
}

/** In-memory store for tests and as a fallback when localStorage is blocked. */
export class MemoryStore implements KeyValueStore {
  readonly data = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.data.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    this.data.set(key, value);
  }

  async remove(key: string): Promise<void> {
    this.data.delete(key);
  }

  async keys(prefix: string): Promise<string[]> {
    return [...this.data.keys()].filter((k) => k.startsWith(prefix));
  }
}

/** Uses localStorage when it works, memory otherwise (the game keeps running, just unsaved). */
export function createBrowserStore(): KeyValueStore {
  try {
    const probe = '__pocket_chaos_probe__';
    globalThis.localStorage.setItem(probe, '1');
    globalThis.localStorage.removeItem(probe);
    return new LocalStorageStore();
  } catch {
    console.warn('[storage] localStorage unavailable, progress will not survive a reload');
    return new MemoryStore();
  }
}
