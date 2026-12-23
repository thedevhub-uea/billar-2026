import { z } from 'zod';
import { pageStore } from '../storage/page-store';
import { CURRENT_SCHEMA_VERSION } from '../storage/save-schema';
import { ClubError, type ClubAccount } from './club';

/**
 * Settings, choices and saves in the player's account. The page keeps working on its own copy, and the
 * account gets it a few seconds after each change. Two copies that grew apart are never merged or replaced
 * without asking: the club keeps the previous versions too.
 */
const [soloKey, localKey] = ['pocket-chaos:save', 'pocket.hotseat.v1'];
const choices = ['lang', 'quality', 'style', 'variant', 'level', 'experience'];
const kept = [...choices.map((name) => 'pocket:' + name), 'ignite.equipment.v1', soloKey, localKey];
const slot = 1;
const metaKey = 'pocket.account';
const bundle = z.object({
  format: z.literal(1),
  schema: z.number().int(),
  touch: z.boolean(),
  values: z.record(z.string(), z.string()),
});
const metadata = z.object({
  player: z.string(),
  name: z.string(),
  guest: z.boolean(),
  version: z.number().int(),
  text: z.string(),
});
type Meta = z.infer<typeof metadata>;

export type ProgressState =
  /** Only in this page. */
  | 'page'
  | 'saving'
  | 'saved'
  /** The club does not answer. It will be sent later. */
  | 'waiting'
  /** The account and this page have different progress. */
  | 'choose'
  | 'expired'
  /** The account has progress of a newer version of the game. */
  | 'outdated'
  | 'refused';

const touch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export class Progress {
  state: ProgressState;
  /** When the account saved the copy that waits for a decision. */
  savedAt = '';
  private meta: Meta | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private queue: Promise<unknown> = Promise.resolve();
  private failures = 0;
  private quiet = false;
  /** This page already knows whose pass it holds. */
  private met = false;

  constructor(
    readonly club: ClubAccount,
    private readonly changed: () => void = () => undefined,
    /** Gaming admits 120 requests every 10 minutes, and a quick match saves every few seconds. */
    private readonly delay = 8000,
  ) {
    this.state = club.entered ? 'saving' : 'page';
    try {
      this.meta = metadata.parse(JSON.parse(pageStore.get(metaKey) ?? ''));
    } catch {
      this.meta = undefined;
    }
    pageStore.watch((key) => {
      if (kept.includes(key) && !this.quiet) this.soon();
    });
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && this.timer) void this.send(true);
      });
  }
  get player() {
    return this.meta;
  }
  /** The menu is a good moment to compare again. */
  get pending() {
    return this.club.entered && !this.met;
  }
  private set(state: ProgressState) {
    this.state = state;
    this.changed();
  }
  private values() {
    const all = kept.map((key) => [key, pageStore.get(key)]).filter(([, value]) => value !== null);
    return Object.fromEntries(all) as Record<string, string>;
  }
  private remember(meta: Meta) {
    this.meta = meta;
    pageStore.set(metaKey, JSON.stringify(meta));
  }
  /** One request at a time, so a version never overtakes the previous one. */
  private enqueue<T>(task: () => Promise<T>) {
    const result = this.queue.then(task);
    this.queue = result.catch(() => undefined);
    return result;
  }
  private soon(ms = this.delay) {
    if (!this.club.entered || !['saving', 'saved', 'waiting'].includes(this.state)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.send(), ms);
  }
  private failed(error: unknown) {
    if (!(error instanceof ClubError)) {
      console.warn('[progress]', error);
      return this.set('refused');
    }
    if (error.expired) {
      this.club.forget();
      this.met = false;
      return this.set('expired');
    }
    if (error.code === 'SAVE_CONFLICT') return this.set('choose');
    if (!error.temporary) {
      console.warn('[progress]', error.code);
      return this.set('refused');
    }
    this.set('waiting');
    this.soon(Math.min(120000, 5000 * 2 ** this.failures++));
  }
  private send(leaving = false) {
    clearTimeout(this.timer);
    this.timer = undefined;
    return this.enqueue(async () => {
      if (!this.club.entered || !this.met || !this.meta || this.state === 'choose') return;
      const text = JSON.stringify(this.values());
      if (text === this.meta.text) return this.set('saved');
      this.set('saving');
      await this.upload(text, this.meta.version, leaving);
    });
  }
  private async upload(text: string, base: number, leaving = false) {
    const document = { format: 1, schema: CURRENT_SCHEMA_VERSION, touch: touch() };
    const full = JSON.stringify({ ...document, values: JSON.parse(text) as object });
    try {
      // Browsers let a request outlive its page only when it is small.
      const version = await this.club.write(slot, full, base, leaving && full.length < 40000);
      this.failures = 0;
      this.remember({ ...this.meta!, version, text });
      this.set('saved');
      if (JSON.stringify(this.values()) !== text) this.soon();
    } catch (error) {
      this.failed(error);
    }
  }
  /**
   * Compares this page with the account. True when the page now has the account's progress and has to read
   * it again. `idle` says whether the player is still in the menu: a match that began meanwhile would save
   * over what arrives, so in that case the comparison waits for the next time.
   */
  meet(idle = () => true): Promise<boolean> {
    return this.enqueue(async () => {
      if (!this.club.entered) return false;
      this.set('saving');
      try {
        const player = await this.club.player();
        const { id, ...who } = player;
        if (this.meta?.player !== id) this.meta = undefined;
        this.meta = { ...(this.meta ?? { version: 0, text: '' }), player: id, ...who };
        this.met = true;
        const remote = await this.club.read(slot);
        const text = JSON.stringify(this.values());
        const changed = text !== this.meta.text;
        if (!remote || remote.version === this.meta.version) {
          if (changed || !remote) await this.upload(text, remote?.version ?? 0);
          else this.set('saved');
          return false;
        }
        if (changed && this.worth()) {
          this.savedAt = remote.savedAt;
          this.set('choose');
          return false;
        }
        if (idle()) return this.adopt(remote);
        this.met = false;
        return false;
      } catch (error) {
        this.failed(error);
        return false;
      }
    });
  }
  /** Something a player would miss: a game to continue or rounds already won. */
  private worth() {
    if (pageStore.get(localKey) !== null) return true;
    try {
      const { data } = JSON.parse(pageStore.get(soloKey) ?? '{}') as {
        data?: { game?: unknown; profile?: { runsPlayed?: number } };
      };
      return !!data?.game || !!data?.profile?.runsPlayed;
    } catch {
      return true;
    }
  }
  private adopt(remote: { version: number; text: string }) {
    const { schema, values, touch: theirs } = bundle.parse(JSON.parse(remote.text));
    if (schema > CURRENT_SCHEMA_VERSION) {
      this.set('outdated');
      return false;
    }
    // Graphics quality belongs to the device: a phone should not open with the settings of a computer.
    if (theirs !== touch()) values['pocket:quality'] = pageStore.get('pocket:quality') ?? 'Low';
    this.quiet = true;
    let stored = true;
    for (const key of kept) stored = pageStore.set(key, values[key]) && stored;
    this.quiet = false;
    this.failures = 0;
    this.remember({
      ...this.meta!,
      version: remote.version,
      text: JSON.stringify(this.values()),
    });
    this.set(stored ? 'saved' : 'refused');
    return true;
  }
  /** The player's answer to two different copies. True when the page has to read its progress again. */
  resolve(answer: 'account' | 'page', idle = () => true): Promise<boolean> {
    return this.enqueue(async () => {
      try {
        const remote = await this.club.read(slot);
        if (answer === 'account' && remote) return idle() && this.adopt(remote);
        await this.upload(JSON.stringify(this.values()), remote?.version ?? 0);
      } catch (error) {
        this.failed(error);
      }
      return false;
    });
  }
  /**
   * Signs out. Progress that is safe in the account leaves this page, because the next person may not be
   * the same. True when the page has to read its progress again.
   */
  async leave() {
    if (this.club.entered && this.meta) await this.send();
    const safe = this.state === 'saved';
    clearTimeout(this.timer);
    this.timer = undefined;
    this.club.leave();
    this.meta = undefined;
    this.met = false;
    this.quiet = true;
    pageStore.set(metaKey);
    if (safe) for (const key of [soloKey, localKey]) pageStore.set(key);
    this.quiet = false;
    this.set('page');
    return safe;
  }
}
