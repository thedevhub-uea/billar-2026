import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Each reload evaluates the module again, with whatever the browser kept.
async function page(
  browser: { history: { state: unknown }; name: string },
  origin = 'null',
  chromium = true,
) {
  vi.resetModules();
  vi.stubGlobal('origin', origin);
  vi.stubGlobal('window', browser);
  vi.stubGlobal('navigator', chromium ? { userAgentData: {} } : {});
  vi.stubGlobal('history', {
    get state() {
      return browser.history.state;
    },
    replaceState: (state: unknown) => {
      browser.history.state = structuredClone(state);
    },
  });
  return (await import('../../src/storage/tab-store')).tabStore;
}
beforeEach(() => {
  vi.stubGlobal('sessionStorage', {
    getItem() {
      throw new DOMException('sandboxed', 'SecurityError');
    },
    setItem() {
      throw new DOMException('sandboxed', 'SecurityError');
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  ['the history entry', (b: { history: { state: unknown }; name: string }) => void (b.name = '')],
  [
    'the tab name',
    (b: { history: { state: unknown }; name: string }) => void (b.history.state = null),
  ],
])('recovers a sandboxed tab through %s', async (_, forget) => {
  const browser = { history: { state: null as unknown }, name: 'unrelated' };
  const first = await page(browser);
  expect(first.get('seat')).toBeNull();
  expect(first.set('seat', 'a')).toBe(true);
  expect(first.set('identity', 'b')).toBe(true);
  forget(browser);
  const second = await page(browser);
  expect(second.get('seat')).toBe('a');
  second.set('seat');
  second.set('identity');
  expect(browser).toEqual({ history: { state: null }, name: '' });
});
it('leaves the tab name alone in engines that keep the history entry', async () => {
  const browser = { history: { state: null as unknown }, name: '' };
  expect((await page(browser, 'null', false)).set('seat', 'a')).toBe(true);
  expect(browser.name).toBe('');
  expect((await page(browser, 'null', false)).get('seat')).toBe('a');
});
it('ignores foreign tab names and malformed state', async () => {
  for (const name of ['{', '[]', 'null', '{"pocket.tab":1}', '{"other":{"seat":"x"}}'])
    expect((await page({ history: { state: 'text' }, name })).get('seat')).toBeNull();
});
it('uses session storage on ordinary origins and reports when it is blocked', async () => {
  const store = await page({ history: { state: null }, name: '' }, 'https://game.test');
  expect(store.get('seat')).toBeNull();
  expect(store.set('seat', 'a')).toBe(false);
  const data = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  expect(store.set('seat', 'a')).toBe(true);
  expect(store.get('seat')).toBe('a');
  store.set('seat');
  expect(store.get('seat')).toBeNull();
});
