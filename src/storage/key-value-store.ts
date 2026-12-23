import { pageStore } from './page-store';

/**
 * Minimal async key/value storage. Async on purpose: today it is backed by what the page remembers,
 * but it can be swapped for IndexedDB (Dexie) without touching SaveManager.
 */
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

export class StorageUnavailableError extends Error {
  constructor() {
    super('Browser storage is not available (private mode, quota exceeded or disabled)');
    this.name = 'StorageUnavailableError';
  }
}

/** The page's own memory. A value that would not survive a reload is an error. */
export class PageStore implements KeyValueStore {
  async get(key: string): Promise<string | null> {
    return pageStore.get(key);
  }

  async set(key: string, value: string): Promise<void> {
    if (!pageStore.set(key, value)) throw new StorageUnavailableError();
  }

  async remove(key: string): Promise<void> {
    if (!pageStore.set(key)) throw new StorageUnavailableError();
  }

  async keys(prefix: string): Promise<string[]> {
    return pageStore.keys(prefix);
  }
}

/** In-memory store for tests and as a fallback when the page cannot remember anything. */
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

/** The game keeps running, just unsaved, when the browser keeps nothing at all. */
export function createBrowserStore(): KeyValueStore {
  if (pageStore.place !== 'none') return new PageStore();
  console.warn('[storage] nothing survives a reload in this browser');
  return new MemoryStore();
}
