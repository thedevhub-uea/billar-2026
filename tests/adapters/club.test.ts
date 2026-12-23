import { createHash } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ClubAccount, ClubError } from '../../src/adapters/club';

const page = new URL('https://club.test/proyectos/billar/web/');
const endpoint = new URL('wss://club.test/proyectos/billar/web/online/sync');
type Call = { url: string; method?: string; headers: Record<string, string>; body: unknown };
let calls: Call[];
let replies: ((call: Call) => [number, unknown] | Error)[];

const ok = (data: unknown) => (): [number, unknown] => [200, { success: true, code: 'OK', data }];
const no = (status: number, code: string) => (): [number, unknown] => [
  status,
  { success: false, code, message: code },
];
const published = (): [number, unknown] => [
  200,
  { game: 'pocket-chaos', api: 'https://club.test/gaming/api/v1/' },
];
const device = ok({
  device_code: 'secret',
  user_code: 'ABCD-EFGH',
  verification_url_complete: 'https://club.test/jugar/dispositivo?code=ABCD-EFGH',
  interval: 2,
  expires_in: 600,
});

beforeEach(() => {
  vi.useFakeTimers();
  calls = [];
  vi.stubGlobal('fetch', (url: URL, init: RequestInit = {}) => {
    const call = {
      url: String(url),
      method: init.method,
      headers: (init.headers ?? {}) as Record<string, string>,
      body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
    };
    calls.push(call);
    const next = replies.shift()!(call);
    return next instanceof Error
      ? Promise.reject(next)
      : Promise.resolve(new Response(JSON.stringify(next[1]), { status: next[0] }));
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function entered() {
  const club = new ClubAccount(page, 'k');
  replies = [published, device, no(400, 'DEVICE_PENDING'), ok({ token: 'pass' })];
  const show = vi.fn();
  const done = club.signIn(show, new AbortController().signal);
  await vi.runAllTimersAsync();
  await done;
  expect(show).toHaveBeenCalledWith(
    'https://club.test/jugar/dispositivo?code=ABCD-EFGH',
    'ABCD-EFGH',
  );
  return club;
}

it('waits for the player and spends one ticket per connection', async () => {
  const club = await entered();
  expect(club.entered).toBe(true);
  replies = [
    ok({ ticket: 'one', parameter: 'gaming-ticket' }),
    ok({ ticket: 'two', parameter: 'gaming-ticket' }),
  ];
  expect((await club.address(endpoint)).href).toBe(endpoint.href + '?gaming-ticket=one');
  expect((await club.address(endpoint)).href).toBe(endpoint.href + '?gaming-ticket=two');
  expect(endpoint.search).toBe('');
  expect(calls.at(-1)!.headers.Authorization).toBe('Bearer pass');
  expect(calls.at(-1)!.url).toBe('https://club.test/gaming/api/v1/play/ticket');
});
it('keeps guests on the plain address without asking the club', async () => {
  replies = [];
  expect(await new ClubAccount(page, 'k').address(endpoint)).toBe(endpoint);
  expect(calls).toHaveLength(0);
});
it('tells a closed pass from a failure that may pass', async () => {
  const club = await entered();
  replies = [no(401, 'SESSION_EXPIRED')];
  await expect(club.address(endpoint)).rejects.toMatchObject({ temporary: false });
  replies = [no(503, 'UNAVAILABLE')];
  await expect(club.address(endpoint)).rejects.toMatchObject({ temporary: true });
  replies = [() => new TypeError('network')];
  await expect(club.address(endpoint)).rejects.toMatchObject({ temporary: true });
  expect(club.entered).toBe(true);
});
it('stops when the player refuses or cancels, and is absent outside the platform', async () => {
  const club = new ClubAccount(page, 'k');
  replies = [published, device, no(400, 'DEVICE_DENIED')];
  const refused = expect(club.signIn(() => {}, new AbortController().signal)).rejects.toThrow(
    ClubError,
  );
  await vi.runAllTimersAsync();
  await refused;
  const control = new AbortController();
  replies = [device];
  const cancelled = expect(club.signIn(() => control.abort(), control.signal)).rejects.toThrow();
  await vi.runAllTimersAsync();
  await cancelled;
  expect(club.entered).toBe(false);
  replies = [() => [404, {}]];
  expect(await new ClubAccount(page, 'k').available()).toBe(false);
});
it('refuses an address that is not https', async () => {
  const club = new ClubAccount(page, 'k');
  replies = [
    published,
    ok({
      device_code: 'secret',
      user_code: 'ABCD-EFGH',
      verification_url_complete: 'javascript:alert(1)',
      interval: 2,
      expires_in: 600,
    }),
  ];
  const show = vi.fn();
  await expect(club.signIn(show, new AbortController().signal)).rejects.toThrow();
  expect(show).not.toHaveBeenCalled();
});
it('reads and writes the progress of the account, with accents', async () => {
  const club = await entered();
  const text = '{"name":"Lucía ✓"}';
  replies = [ok({ subject: 's', player: { display_name: 'Ana', guest: true } })];
  expect(await club.player()).toEqual({ id: 's', name: 'Ana', guest: true });
  replies = [no(404, 'NOT_FOUND')];
  expect(await club.read(1)).toBeNull();
  replies = [ok({ version: 4 })];
  expect(await club.write(1, text, 3)).toBe(4);
  const sent = calls.at(-1)!;
  expect(sent).toMatchObject({
    method: 'PUT',
    url: 'https://club.test/gaming/api/v1/play/saves/1',
  });
  const { data, sha256, base_version } = sent.body as Record<string, string>;
  expect(base_version).toBe(3);
  expect(Buffer.from(data!, 'base64').toString()).toBe(text);
  expect(sha256).toBe(createHash('sha256').update(text).digest('hex'));
  replies = [ok({ version: 4, data, saved_at: '2026-12-23T18:00:00Z' })];
  expect(await club.read(1)).toEqual({ version: 4, savedAt: '2026-12-23T18:00:00Z', text });
  expect(calls.at(-1)).toMatchObject({ method: 'GET', body: undefined });
  replies = [no(409, 'SAVE_CONFLICT')];
  await expect(club.write(1, text, 3)).rejects.toMatchObject({ code: 'SAVE_CONFLICT' });
  replies = [no(401, 'SESSION_EXPIRED')];
  await expect(club.read(1)).rejects.toMatchObject({ expired: true });
});
