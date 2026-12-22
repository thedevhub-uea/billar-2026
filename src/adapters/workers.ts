/** True inside a sandboxed document, such as a project page of The Dev Hub. */
export const isolated = globalThis.origin === 'null';

const sources = new Map<string, string>();

/** Load the text of each worker before an isolated page needs it. Other pages use the URL as is. */
export async function prepareWorkers(urls: string[]) {
  if (!isolated) return;
  await Promise.all(
    urls.map(async (url) => {
      try {
        const text = await import(/* @vite-ignore */ url.replace(/\.js$/, '.text.js'));
        sources.set(url, 'data:text/javascript;charset=utf-8,' + encodeURIComponent(text.default));
      } catch (error) {
        // Both callers have a main-thread fallback.
        console.warn('Worker source unavailable', error);
      }
    }),
  );
}
export function spawnWorker(url: string): Worker {
  const inline = sources.get(url);
  return inline ? new Worker(inline) : new Worker(url, { type: 'module' });
}
