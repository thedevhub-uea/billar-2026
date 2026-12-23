import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClubAccount } from '../../src/adapters/club';

type Copy = { version: number; text: string; savedAt: string };
/** The part of the club this module uses, with the same rules: versions, conflicts and closed passes. */
class Club {
  entered = true;
  copy: Copy | null = null;
  id = 'a';
  fails: Error | null = null;
  writes = 0;
  constructor(private readonly failure: (code: string) => Error) {}
  private check() {
    if (this.fails) throw this.fails;
  }
  async player() {
    this.check();
    return { id: this.id, name: 'Ana', guest: false };
  }
  async read() {
    this.check();
    return this.copy && { ...this.copy };
  }
  async write(_: number, text: string, base: number) {
    this.check();
    if (base !== (this.copy?.version ?? 0)) throw this.failure('SAVE_CONFLICT');
    this.writes++;
    this.copy = { version: base + 1, text, savedAt: '2026-12-23T18:00:00Z' };
    return this.copy.version;
  }
  forget() {
    this.entered = false;
  }
  leave() {
    this.entered = false;
  }
  values() {
    return (JSON.parse(this.copy!.text) as { values: Record<string, string> }).values;
  }
}
const save = (round: number) =>
  JSON.stringify({ data: { game: null, profile: { bestRound: round, runsPlayed: round } } });

async function page(club?: Club) {
  vi.resetModules();
  const [{ pageStore }, { Progress }, { ClubError }] = await Promise.all([
    import('../../src/storage/page-store'),
    import('../../src/adapters/progress'),
    import('../../src/adapters/club'),
  ]);
  club ??= new Club((code) => new ClubError(code, false));
  const progress = new Progress(club as unknown as ClubAccount);
  return { pageStore, progress, club, ClubError };
}
let kept: Map<string, string>;
beforeEach(() => {
  vi.useFakeTimers();
  kept = new Map();
  const storage = {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  };
  vi.stubGlobal('localStorage', storage);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('does nothing without an account', async () => {
  const { progress, pageStore, club } = await page();
  club.entered = false;
  pageStore.set('pocket-chaos:save', save(1));
  expect(await progress.meet()).toBe(false);
  await vi.runAllTimersAsync();
  expect(club.writes).toBe(0);
});
it('sends the page to an empty account and then each change once', async () => {
  const { progress, pageStore, club } = await page();
  pageStore.set('pocket-chaos:save', save(1));
  pageStore.set('pocket.online.secret', 'ticket');
  expect(await progress.meet()).toBe(false);
  expect(progress.state).toBe('saved');
  expect(progress.player).toMatchObject({ name: 'Ana', guest: false });
  expect(club.values()).toEqual({ 'pocket-chaos:save': save(1) });
  for (const quality of ['Medium', 'High', 'Ultra']) pageStore.set('pocket:quality', quality);
  await vi.runAllTimersAsync();
  expect(club.writes).toBe(2);
  expect(club.values()['pocket:quality']).toBe('Ultra');
  pageStore.set('pocket:quality', 'Ultra');
  await vi.runAllTimersAsync();
  expect(club.writes).toBe(2);
});
it('brings the account to a page without progress and keeps the quality of another kind of device', async () => {
  const first = await page();
  first.pageStore.set('pocket-chaos:save', save(3));
  first.pageStore.set('pocket:quality', 'Ultra');
  first.pageStore.set('pocket:experience', '{"music":10}');
  await first.progress.meet();

  vi.clearAllTimers();
  kept.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const phone = await page(first.club);
  phone.pageStore.set('pocket:quality', 'Low');
  expect(await phone.progress.meet()).toBe(true);
  expect(phone.pageStore.get('pocket-chaos:save')).toBe(save(3));
  expect(phone.pageStore.get('pocket:experience')).toBe('{"music":10}');
  expect(phone.pageStore.get('pocket:quality')).toBe('Low');
  expect(phone.progress.state).toBe('saved');
});

it('does not replace the page under a match that began meanwhile', async () => {
  const first = await page();
  first.pageStore.set('pocket-chaos:save', save(3));
  await first.progress.meet();
  vi.clearAllTimers();
  kept.clear();

  const { progress, pageStore, club } = await page(first.club);
  let playing = true;
  expect(await progress.meet(() => !playing)).toBe(false);
  pageStore.set('pocket-chaos:save', save(1));
  await vi.runAllTimersAsync();
  expect(club.values()['pocket-chaos:save']).toBe(save(3));

  // Back in the menu the player decides.
  playing = false;
  expect(progress.pending).toBe(true);
  expect(await progress.meet(() => !playing)).toBe(false);
  expect(progress.state).toBe('choose');
});

describe('two different copies', () => {
  async function split() {
    const first = await page();
    first.pageStore.set('pocket-chaos:save', save(3));
    await first.progress.meet();
    // Another device: the first page is closed.
    vi.clearAllTimers();
    kept.clear();
    const second = await page(first.club);
    second.pageStore.set('pocket-chaos:save', save(1));
    expect(await second.progress.meet()).toBe(false);
    expect(second.progress.state).toBe('choose');
    expect(second.progress.savedAt).toBe('2026-12-23T18:00:00Z');
    return second;
  }
  it('waits for the player and writes nothing meanwhile', async () => {
    const { pageStore, club } = await split();
    pageStore.set('pocket:lang', 'en');
    await vi.runAllTimersAsync();
    expect(club.writes).toBe(1);
  });
  it('keeps the one of the account', async () => {
    const { progress, pageStore, club } = await split();
    expect(await progress.resolve('account')).toBe(true);
    expect(pageStore.get('pocket-chaos:save')).toBe(save(3));
    expect(club.writes).toBe(1);
  });
  it('keeps the one of the page as a new version', async () => {
    const { progress, club } = await split();
    expect(await progress.resolve('page')).toBe(false);
    expect(club.values()['pocket-chaos:save']).toBe(save(1));
    expect(club.copy!.version).toBe(2);
    expect(progress.state).toBe('saved');
  });
  it('notices another device that saved in the middle', async () => {
    const { progress, pageStore, club } = await page();
    await progress.meet();
    club.copy!.version = 7;
    pageStore.set('pocket-chaos:save', save(2));
    await vi.runAllTimersAsync();
    expect(progress.state).toBe('choose');
  });
});
it('waits for a club that does not answer and sends the last copy later', async () => {
  const { progress, pageStore, club, ClubError } = await page();
  await progress.meet();
  club.fails = new ClubError('UNREACHABLE', true);
  pageStore.set('pocket-chaos:save', save(2));
  await vi.advanceTimersByTimeAsync(8000);
  expect(progress.state).toBe('waiting');
  club.fails = null;
  pageStore.set('pocket-chaos:save', save(4));
  await vi.runAllTimersAsync();
  expect(progress.state).toBe('saved');
  expect(club.values()['pocket-chaos:save']).toBe(save(4));
});
it('keeps the page when the pass ends, and continues with the same account only', async () => {
  const { progress, pageStore, club, ClubError } = await page();
  pageStore.set('pocket-chaos:save', save(1));
  await progress.meet();
  club.fails = new ClubError('SESSION_EXPIRED', false, true);
  pageStore.set('pocket-chaos:save', save(2));
  await vi.runAllTimersAsync();
  expect(progress.state).toBe('expired');
  expect(club.entered).toBe(false);
  expect(pageStore.get('pocket-chaos:save')).toBe(save(2));

  club.fails = null;
  club.entered = true;
  expect(progress.pending).toBe(true);
  await progress.meet();
  expect(club.values()['pocket-chaos:save']).toBe(save(2));

  // Somebody else signs in on this page: their progress is not replaced.
  const other = new Club((code) => new ClubError(code, false));
  Object.assign(other, {
    id: 'b',
    copy: { version: 2, text: club.copy!.text.replace('"lang"', ''), savedAt: '' },
  });
  const next = await page(other);
  await next.progress.meet();
  expect(next.progress.state).toBe('choose');
  expect(other.writes).toBe(0);
});
it('does not open progress of a newer game, nor replaces it', async () => {
  const { progress, club, pageStore } = await page();
  const text = JSON.stringify({ format: 1, schema: 999, touch: false, values: {} });
  club.copy = { version: 1, text, savedAt: '' };
  expect(await progress.meet()).toBe(false);
  expect(progress.state).toBe('outdated');
  pageStore.set('pocket-chaos:save', save(1));
  await vi.runAllTimersAsync();
  expect(club.writes).toBe(0);
});
it('leaves nothing for the next person once it is safe in the account', async () => {
  const { progress, pageStore, club, ClubError } = await page();
  await progress.meet();
  pageStore.set('pocket-chaos:save', save(5));
  expect(await progress.leave()).toBe(true);
  expect(club.values()['pocket-chaos:save']).toBe(save(5));
  expect(pageStore.get('pocket-chaos:save')).toBeNull();
  expect(progress.state).toBe('page');

  club.entered = true;
  await progress.meet();
  club.fails = new ClubError('UNREACHABLE', true);
  pageStore.set('pocket-chaos:save', save(6));
  expect(await progress.leave()).toBe(false);
  expect(pageStore.get('pocket-chaos:save')).toBe(save(6));
});
