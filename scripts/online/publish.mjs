// Records the verified release as a commit on its own branch, which the hosting panel synchronizes.
// It never pushes. Usage: node scripts/online/publish.mjs [branch]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import assert from 'node:assert/strict';
import { audit, root } from './verify.mjs';

const branch = process.argv[2] ?? 'pocket-chaos-release';
assert.match(branch, /^[a-z][a-z0-9-]{0,60}$/, 'Branch');
audit();
const { sha } = JSON.parse(readFileSync(join(root, 'release.json'), 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'pocket-release-'));
const run = (args, options) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options });
const repository = resolve(run(['rev-parse', '--absolute-git-dir']).trim());
// A separate index keeps the checkout, its branch and its staged changes untouched.
const env = { ...process.env, GIT_DIR: repository, GIT_INDEX_FILE: join(dir, 'index') };
const git = (...args) => run(args, { env: { ...env, GIT_WORK_TREE: root }, cwd: root }).trim();
const known = (ref) => {
  try {
    return git('rev-parse', '--verify', '--quiet', ref);
  } catch {
    return undefined;
  }
};
try {
  // The manifest covers exact bytes, so no line ending may change on the way.
  git('-c', 'core.autocrlf=false', 'add', '--all', '--force', '.');
  const tree = git('write-tree');
  const parent = known('refs/remotes/origin/' + branch) ?? known('refs/heads/' + branch);
  if (parent && known(parent + '^{tree}') === tree) {
    console.info('Unchanged', branch, parent);
  } else {
    const message = 'Release ' + sha.slice(0, 12) + '\n\nBuilt from ' + sha;
    const commit = git('commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message);
    git('update-ref', 'refs/heads/' + branch, commit);
    console.info('Recorded', branch, commit);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
