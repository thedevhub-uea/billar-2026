import { isolated } from '../adapters/workers';

/**
 * What one tab remembers. Sandboxed pages have no sessionStorage. There, Firefox and WebKit keep the state of
 * the history entry across a reload. Chromium keeps only the tab name, which another page of the same
 * site could read afterwards, so no other engine writes it.
 */
const field = 'pocket.tab';
type Values = Record<string, string>;
const parse = (text: unknown): Values | undefined => {
  try {
    const data: unknown = typeof text === 'string' ? JSON.parse(text) : text;
    const values = (data as Record<string, unknown> | null)?.[field];
    return values && typeof values === 'object' ? (values as Values) : undefined;
  } catch {
    return undefined;
  }
};
let memory: Values | undefined,
  works = false,
  retry: ReturnType<typeof setTimeout> | undefined;
function load(): Values {
  memory ??= { ...(parse(history.state) ?? parse(window.name)) };
  return memory;
}
function write() {
  const state = Object.keys(load()).length ? { [field]: load() } : null;
  history.replaceState(state, '');
  if ('userAgentData' in navigator || !state) window.name = state ? JSON.stringify(state) : '';
  works = true;
}
/** WebKit admits 100 changes of the entry every 30 seconds. The last values are written a little later. */
function later() {
  retry ??= setTimeout(() => {
    retry = undefined;
    try {
      write();
    } catch {
      later();
    }
  }, 5000);
  return true;
}
export const tabStore = {
  get(key: string): string | null {
    if (isolated) return load()[key] ?? null;
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  /** Returns false when the value will not survive a reload. */
  set(key: string, value?: string): boolean {
    try {
      if (isolated) {
        const values = load();
        if (value === undefined) delete values[key];
        else values[key] = value;
        write();
      } else if (value === undefined) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
      return true;
    } catch {
      return isolated && works && later();
    }
  },
  keys(): string[] {
    if (isolated) return Object.keys(load());
    try {
      return Object.keys(sessionStorage);
    } catch {
      return [];
    }
  },
};
