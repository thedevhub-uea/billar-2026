import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** The rules outside any block, without comments. */
function outermost(css: string) {
  const found: string[] = [];
  let depth = 0,
    head = '';
  for (const c of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (c === '{' && depth++ === 0) found.push(head.trim());
    if (c === '}') depth--;
    if (depth === 0) head = c === '}' ? '' : head + c;
  }
  return found;
}
// The game loads these files before anybody opens the sandbox. Loose rules moved its menu once.
it.each(['src/ignite/ui/style.css', 'src/adapters/ignite/jokers.css'])(
  '%s only applies to an open sandbox',
  (file) => {
    const rules = outermost(readFileSync(file, 'utf8'));
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules)
      expect(rule).toMatch(/^(:where\(html\.ignite\)|@font-face|@keyframes .+)$/);
  },
);
