import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const [
  folder,
  channel = 'chrome',
  width = '1280',
  cases = 'game,orbital,macro,break,spin,slow,all16,still,dof,blur,noShadow,burst',
  order = 'BC',
] = process.argv.slice(2);
if (
  !folder ||
  existsSync(folder) ||
  !['BC', 'CB'].includes(order) ||
  !['chromium', 'chrome', 'msedge', 'firefox', 'webkit'].includes(channel) ||
  !['960', '1280', '1920', '2560', '3840'].includes(width) ||
  !cases
    .split(',')
    .every((x) =>
      [
        'game',
        'orbital',
        'macro',
        'break',
        'spin',
        'slow',
        'all16',
        'still',
        'dof',
        'blur',
        'noShadow',
        'burst',
        'contact',
        'follow',
        'switch',
        'moving',
      ].includes(x),
    )
)
  throw Error('Use a new output directory and supported target');
for (const stage of order) {
  execFileSync(
    process.execPath,
    ['docs/optimization/lab/run.mjs', channel, 'core', width, '3', '30', '12'],
    {
      stdio: 'inherit',
      timeout: 600000,
      env: {
        ...process.env,
        AUDIT_OUT: resolve(folder, stage),
        AUDIT_CASES: cases,
        AUDIT_RAW: '1',
        AUDIT_REV: stage === 'B' ? process.env.PAIR_BEFORE ?? '' : process.env.PAIR_AFTER ?? '',
        AUDIT_BASELINE: stage === 'B' && !process.env.PAIR_BEFORE ? '1' : '0',
      },
    },
  );
}
execFileSync(
  process.execPath,
  ['docs/optimization/implementation/compare.mjs', folder, channel + '-core-' + width],
  { stdio: 'inherit' },
);
