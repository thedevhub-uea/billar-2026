import { describe, expect, it } from 'vitest';
import { ApiClient, ApiError, type FetchLike } from '../../src/api/api-client';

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
