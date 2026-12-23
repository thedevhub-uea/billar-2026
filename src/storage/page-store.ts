import { tabStore } from './tab-store';

/**
 * What the game remembers by itself: settings, choices and saves. An ordinary page uses the browser's storage.
 * A sandboxed page has none, so its data lives as long as the open page, through reloads.
 */
export type Place = 'browser' | 'page' | 'none';

let place: Place | undefined;
const watchers = new Set<(key: string) => void>();
const probe = '__pocket_chaos_probe__';

function find(): Place {
  try {
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return 'browser';
  } catch {
    const kept = tabStore.set(probe, '1');
    tabStore.set(probe);
    return kept ? 'page' : 'none';
  }
}
export const pageStore = {
  get place() {
    return (place ??= find());
  },
  get(key: string): string | null {
    try {
      return this.place === 'browser' ? localStorage.getItem(key) : tabStore.get(key);
    } catch {
      return null;
    }
  },
  /** Without a value it forgets the key. Returns false when the value will not survive a reload. */
  set(key: string, value?: string): boolean {
    try {
      if (this.place !== 'browser') {
        if (!tabStore.set(key, value)) return false;
      } else if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      return false;
    }
    for (const watcher of watchers) watcher(key);
    return true;
  },
  keys(prefix: string): string[] {
    const all = this.place === 'browser' ? Object.keys(localStorage) : tabStore.keys();
    return all.filter((key) => key.startsWith(prefix));
  },
  watch(watcher: (key: string) => void) {
    watchers.add(watcher);
    return () => watchers.delete(watcher);
  },
};
