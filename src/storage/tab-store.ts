import { isolated } from '../adapters/workers';

/**
 * Secrets of one tab. Sandboxed pages have no sessionStorage. There, Firefox and WebKit keep the state of
 * the history entry across a reload, and Chromium keeps the tab name, which it clears on other sites.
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
let memory: Values | undefined;
function load(): Values {
  memory ??= { ...(parse(history.state) ?? parse(window.name)) };
  return memory;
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
        const state = Object.keys(values).length ? { [field]: values } : null;
        history.replaceState(state, '');
        window.name = state ? JSON.stringify(state) : '';
      } else if (value === undefined) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
};
