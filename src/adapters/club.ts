import { z } from 'zod';
import { tabStore } from '../storage/tab-store';

/**
 * Player accounts of the club. The platform says which game this page is and where its public API lives.
 * The page never sees a password: the player approves the entry on a page of the club, and the game gets a
 * pass that only works here. Each connection spends a ticket, which the gateway of the platform turns into
 * an identity signed for the game service.
 */
const published = z.object({ game: z.string().min(1), api: z.url() });
const envelope = z.object({ success: z.boolean(), code: z.string(), data: z.unknown().optional() });
const pending = z.object({
  device_code: z.string(),
  user_code: z.string(),
  verification_url_complete: z.url({ protocol: /^https$/ }),
  interval: z.number().positive(),
  expires_in: z.number().positive(),
});
const pass = z.object({ token: z.string().min(1) });
const admission = z.object({ ticket: z.string().min(1), parameter: z.string().min(1) });
const player = z.object({
  subject: z.string().min(1),
  player: z.object({ display_name: z.string(), guest: z.boolean() }),
});
const written = z.object({ version: z.number().int().positive() });
const copy = written.extend({ data: z.base64(), saved_at: z.string() });

export class ClubError extends Error {
  constructor(
    readonly code: string,
    /** The same request may work later, so the pass is still good. */
    readonly temporary: boolean,
    /** The pass no longer works. */
    readonly expired = false,
  ) {
    super(code);
  }
}
const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });

export class ClubAccount {
  private service?: z.infer<typeof published>;
  private token: string | null;

  constructor(
    private readonly page: URL,
    private readonly key: string,
  ) {
    this.token = tabStore.get(key);
  }
  get entered() {
    return this.token !== null;
  }
  /** False outside the platform, where only guests can play. */
  async available() {
    if (this.service) return true;
    try {
      const reply = await fetch(new URL('.well-known/gaming.json', this.page), {
        credentials: 'omit',
      });
      if (!reply.ok) return false;
      this.service = published.parse(await reply.json());
      return true;
    } catch {
      return false;
    }
  }
  private async call(
    path: string,
    body?: object,
    { signal, method = 'POST', keepalive = false }: RequestInit = {},
  ) {
    if (!(await this.available())) throw new ClubError('UNREACHABLE', true);
    let response: Response, reply: z.infer<typeof envelope>;
    try {
      response = await fetch(new URL(path, this.service!.api), {
        method,
        body: body && JSON.stringify(body),
        headers: {
          ...(body && { 'Content-Type': 'application/json' }),
          ...(this.token && { Authorization: 'Bearer ' + this.token }),
        },
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal,
        keepalive,
      });
      reply = envelope.parse(await response.json());
    } catch {
      signal?.throwIfAborted();
      throw new ClubError('UNREACHABLE', true);
    }
    if (!reply.success)
      throw new ClubError(
        reply.code,
        response.status === 429 || response.status >= 500,
        response.status === 401,
      );
    return reply.data;
  }
  /** `show` gets the address the player has to open. It must be a link, because browsers block other windows. */
  async signIn(show: (address: string, code: string) => void, signal: AbortSignal) {
    this.forget();
    await this.available();
    const root = 'games/' + encodeURIComponent(this.service?.game ?? '') + '/device';
    const request = pending.parse(await this.call(root, {}, { signal }));
    show(request.verification_url_complete, request.user_code);
    let wait = request.interval * 1000;
    for (const limit = Date.now() + request.expires_in * 1000; Date.now() < limit;) {
      await pause(wait, signal);
      try {
        const reply = await this.call(
          root + '/token',
          { device_code: request.device_code },
          { signal },
        );
        this.token = pass.parse(reply).token;
        tabStore.set(this.key, this.token);
        return;
      } catch (error) {
        if (!(error instanceof ClubError)) throw error;
        if (error.code === 'DEVICE_SLOW_DOWN') wait += 2000;
        else if (error.code !== 'DEVICE_PENDING' && !error.temporary) throw error;
      }
    }
    throw new ClubError('DEVICE_EXPIRED', false);
  }
  /** Address of one connection. A guest uses the plain one. */
  async address(endpoint: URL) {
    if (!this.token) return endpoint;
    const { ticket, parameter } = admission.parse(await this.call('play/ticket', {}));
    const address = new URL(endpoint);
    address.searchParams.set(parameter, ticket);
    return address;
  }
  async player() {
    const me = player.parse(await this.call('play/me', undefined, { method: 'GET' }));
    return { id: me.subject, name: me.player.display_name, guest: me.player.guest };
  }
  /** What the account keeps in a slot of this game, or null while it is empty. */
  async read(slot: number) {
    try {
      const reply = await this.call('play/saves/' + slot, undefined, { method: 'GET' });
      const { version, data, saved_at } = copy.parse(reply);
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      return { version, savedAt: saved_at, text: new TextDecoder().decode(bytes) };
    } catch (error) {
      if (error instanceof ClubError && error.code === 'NOT_FOUND') return null;
      throw error;
    }
  }
  /** `base` is the version this text comes from. The club refuses it when another device saved later. */
  async write(slot: number, text: string, base: number, keepalive = false) {
    const bytes = new TextEncoder().encode(text);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const body = {
      data: btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')),
      sha256: Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join(''),
      base_version: base,
    };
    const reply = await this.call('play/saves/' + slot, body, { method: 'PUT', keepalive });
    return written.parse(reply).version;
  }
  forget() {
    this.token = null;
    tabStore.set(this.key);
  }
  /** Ends the pass on the club too. Without network it expires on its own. */
  leave() {
    if (this.token) void this.call('auth/logout', {}).catch(() => undefined);
    this.forget();
  }
}
