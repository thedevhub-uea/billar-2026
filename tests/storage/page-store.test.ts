import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Each load is a new page of the same tab. */
async function open() {
  vi.resetModules();
  const [{ pageStore }, stores] = await Promise.all([
    import('../../src/storage/page-store'),
    import('../../src/storage/key-value-store'),
  ]);
  return { pageStore, ...stores };
}
class FakeStorage {
  [key: string]: unknown;
  getItem(key: string) {
    return Object.hasOwn(this, key) ? this[key] : null;
  }
  setItem(key: string, value: string) {
    this[key] = value;
  }
  removeItem(key: string) {
    delete this[key];
  }
}
const blocked = () => {
  throw new DOMException('sandboxed', 'SecurityError');
};
let entry: { state: unknown };
let changes: number;
beforeEach(() => {
  vi.useFakeTimers();
  entry = { state: null };
  changes = Infinity;
  vi.stubGlobal('window', { name: '' });
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('history', {
    get state() {
      return entry.state;
    },
    replaceState(state: unknown) {
      if (changes-- <= 0) blocked();
      entry.state = structuredClone(state);
    },
  });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('an ordinary page', () => {
  beforeEach(() => {
    vi.stubGlobal('origin', 'https://game.test');
    vi.stubGlobal('localStorage', new FakeStorage());
  });
  it('uses the storage of the browser and lists it by prefix', async () => {
    const { pageStore, createBrowserStore } = await open();
    expect(pageStore.place).toBe('browser');
    const store = createBrowserStore();
    await store.set('a:1', 'x');
    await store.set('a:2', 'y');
    await store.set('b:1', 'z');
    expect(localStorage.getItem('a:1')).toBe('x');
    expect((await store.keys('a:')).sort()).toEqual(['a:1', 'a:2']);
    await store.remove('a:1');
    expect(await store.get('a:1')).toBeNull();
    expect(entry.state).toBeNull();
  });
  it('turns quota errors into StorageUnavailableError', async () => {
    const { createBrowserStore, StorageUnavailableError } = await open();
    const store = createBrowserStore();
    await store.set('k', 'v');
    vi.stubGlobal('localStorage', { ...localStorage, setItem: blocked });
    await expect(store.set('k', 'w')).rejects.toBeInstanceOf(StorageUnavailableError);
  });
});

describe('a sandboxed page', () => {
  beforeEach(() => {
    vi.stubGlobal('origin', 'null');
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
  });
  it('keeps settings and saves through a reload, and tells who is watching', async () => {
    const first = await open();
    expect(first.pageStore.place).toBe('page');
    const seen = vi.fn();
    const stop = first.pageStore.watch(seen);
    first.pageStore.set('pocket:quality', 'High');
    await first.createBrowserStore().set('pocket-chaos:save', '{}');
    stop();
    first.pageStore.set('pocket:lang', 'en');
    expect(seen.mock.calls).toEqual([['pocket:quality'], ['pocket-chaos:save']]);

    const { pageStore, createBrowserStore } = await open();
    expect(pageStore.get('pocket:quality')).toBe('High');
    expect(await createBrowserStore().get('pocket-chaos:save')).toBe('{}');
    expect(pageStore.keys('pocket').sort()).toEqual([
      'pocket-chaos:save',
      'pocket:lang',
      'pocket:quality',
    ]);
  });
  it('writes the last values later when the browser limits how often', async () => {
    const { pageStore } = await open();
    expect(pageStore.set('a', '1')).toBe(true);
    changes = 0;
    expect(pageStore.set('a', '2')).toBe(true);
    expect(pageStore.set('a', '3')).toBe(true);
    expect((await open()).pageStore.get('a')).toBe('1');
    changes = Infinity;
    await vi.advanceTimersByTimeAsync(5000);
    expect((await open()).pageStore.get('a')).toBe('3');
  });
  it('says so when nothing survives', async () => {
    changes = 0;
    const { pageStore, createBrowserStore, MemoryStore } = await open();
    expect(pageStore.place).toBe('none');
    expect(pageStore.set('a', '1')).toBe(false);
    expect(createBrowserStore()).toBeInstanceOf(MemoryStore);
  });
});
