import type { Plugin } from 'vite';

/**
 * A sandboxed page has an opaque origin: browsers refuse its same-URL workers, and WebKit also refuses
 * to fetch their source. Module imports still work, so publish each classic worker as text too.
 */
export function workerText(): Plugin {
  return {
    name: 'worker-text',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type !== 'asset' || !/worker-[\w-]+\.js$/.test(file.fileName)) continue;
          const code =
            typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
          this.emitFile({
            type: 'asset',
            fileName: file.fileName.replace(/\.js$/, '.text.js'),
            source: 'export default ' + JSON.stringify(code) + ';\n',
          });
        }
      },
    },
  };
}
