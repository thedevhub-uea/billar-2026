import { describe, expect, it } from 'vitest';
import { ApiClient, ApiError, type FetchLike } from '../../src/api/api-client';
import { LocalStorageStore, StorageUnavailableError } from '../../src/storage/key-value-store';

/** Minimal Storage implementation (Node has no localStorage). */
class FakeStorage implements Storage {
  private map = new Map<string, string>();
  failWrites = false;
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    if (this.failWrites) throw new DOMException('Quota exceeded', 'QuotaExceededError');
    this.map.set(key, value);
  }
}

describe('LocalStorageStore', () => {
  it('reads, writes, lists by prefix and removes', async () => {
    const store = new LocalStorageStore(new FakeStorage());
    await store.set('a:1', 'x');
    await store.set('a:2', 'y');
    await store.set('b:1', 'z');
    expect(await store.get('a:1')).toBe('x');
    expect((await store.keys('a:')).sort()).toEqual(['a:1', 'a:2']);
    await store.remove('a:1');
    expect(await store.get('a:1')).toBeNull();
  });

  it('turns quota errors into StorageUnavailableError', async () => {
    const storage = new FakeStorage();
    storage.failWrites = true;
    await expect(new LocalStorageStore(storage).set('k', 'v')).rejects.toBeInstanceOf(
      StorageUnavailableError,
    );
  });
});

describe('ApiClient', () => {
  const jsonResponse = (status: number, body: unknown) =>
    new Response(body === null ? '' : JSON.stringify(body), { status });

  it('me() returns null when not logged in', async () => {
    const api = new ApiClient('/api/v1', async () => jsonResponse(200, { user: null }));
    expect(await api.me()).toBeNull();
  });

  it('login sends JSON and returns the profile', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return jsonResponse(200, { username: 'mafer', email: '', chips: 0, dateJoined: '' });
    };
    const api = new ApiClient('/api/v1', fetchImpl, () => 'tok');
    const user = await api.login('mafer', 'secret');
    expect(user.username).toBe('mafer');
    expect(calls[0]!.url).toBe('/api/v1/auth/login');
    expect(calls[0]!.init?.method).toBe('POST');
    expect(JSON.parse(String(calls[0]!.init?.body))).toEqual({
      username: 'mafer',
      password: 'secret',
    });
  });

  it('throws ApiError with the server message on failure', async () => {
    const api = new ApiClient('/api/v1', async () => jsonResponse(400, { error: 'Wrong' }));
    await expect(api.login('a', 'b')).rejects.toMatchObject({
      status: 400,
      body: { error: 'Wrong' },
    });
    await expect(api.login('a', 'b')).rejects.toBeInstanceOf(ApiError);
  });
});
