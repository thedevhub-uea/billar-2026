/**
 * HTTP client for the Django backend (docs/05, section 7).
 *
 * Auth uses Django sessions + CSRF (RNF-12): the browser keeps the session cookie and we
 * send the CSRF token in the X-CSRFToken header on every request that changes data.
 * The frontend and the API are served from the same origin (nginx proxies /api), so no
 * CORS configuration is needed.
 */
import type { SaveEnvelope } from '@shared';

export interface UserProfile {
  username: string;
  email: string;
  chips: number;
  dateJoined: string;
}

export interface RemoteSave {
  /** Server-side counter, increases on every accepted upload. 0 = nothing stored yet. */
  revision: number;
  envelope: SaveEnvelope | null;
  updatedAt: string | null;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(`API error ${status}`);
    this.name = 'ApiError';
  }
}

/** Thrown by putSave when someone else uploaded first. Contains the server copy. */
export class SyncConflictError extends Error {
  constructor(public readonly remote: RemoteSave) {
    super('Sync conflict: the server has a newer save');
    this.name = 'SyncConflictError';
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export class ApiClient {
  constructor(
    private readonly baseUrl = '/api/v1',
    private readonly fetchImpl: FetchLike = (input, init) => globalThis.fetch(input, init),
    private readonly readCookie: (name: string) => string | null = readDocumentCookie,
  ) {}

  // ---------------------------------------------------------------- auth

  /** Makes Django set the csrftoken cookie. Call once at startup. */
  async ensureCsrf(): Promise<void> {
    await this.request('GET', '/auth/csrf');
  }

  register(username: string, password: string, email = ''): Promise<UserProfile> {
    return this.request('POST', '/auth/register', { username, password, email });
  }

  login(username: string, password: string): Promise<UserProfile> {
    return this.request('POST', '/auth/login', { username, password });
  }

  async logout(): Promise<void> {
    await this.request('POST', '/auth/logout');
  }

  /** Current user, or null if not logged in. */
  async me(): Promise<UserProfile | null> {
    const { user } = await this.request<{ user: UserProfile | null }>('GET', '/auth/me');
    return user;
  }

  /** Deletes the account and all its data (RNF-15). */
  async deleteAccount(password: string): Promise<void> {
    await this.request('POST', '/profile/delete', { password });
  }

  // ---------------------------------------------------------------- sync

  getSave(): Promise<RemoteSave> {
    return this.request('GET', '/sync');
  }

  /**
   * Uploads a save. `baseRevision` is the server revision this save was based on;
   * if the server has moved on since then it answers 409 and we throw SyncConflictError.
   */
  async putSave(envelope: SaveEnvelope, baseRevision: number): Promise<RemoteSave> {
    try {
      return await this.request<RemoteSave>('PUT', '/sync', { baseRevision, envelope });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        throw new SyncConflictError(error.body as RemoteSave);
      }
      throw error;
    }
  }

  // ---------------------------------------------------------------- internals

  private async request<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (method !== 'GET') {
      const token = this.readCookie('csrftoken');
      if (token) headers['X-CSRFToken'] = token;
    }
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const data: unknown = text ? JSON.parse(text) : null;
    if (!response.ok) throw new ApiError(response.status, data);
    return data as T;
  }
}

function readDocumentCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}
