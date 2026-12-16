import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkEntry, checkManifest, type AssetEntry, type AssetManifest } from './manifest-rules';

const ROOT = join(import.meta.dirname, '..', '..');

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const item of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const path = join(dir, item.name);
    if (item.isDirectory()) out.push(...listFiles(path));
    else out.push(relative('.', path).split(sep).join('/'));
  }
  return out;
}

const verified: AssetEntry = {
  file: 'public/sounds/pocket-hit.ogg',
  kind: 'sound',
  author: 'Someone',
  source: 'https://freesound.org/s/1/',
  license: 'CC0-1.0',
  obtained: '2026-12-16',
  modifications: 'trimmed to 300 ms',
  attribution: 'none',
  status: 'verified',
};

describe('asset manifest rules', () => {
  it('accepts a complete verified entry', () => {
    expect(checkEntry(verified)).toEqual([]);
  });

  it('reports missing fields', () => {
    const rest: Partial<AssetEntry> = { ...verified };
    delete rest.author;
    expect(checkEntry(rest)).toEqual(['public/sounds/pocket-hit.ogg: missing field "author"']);
  });

  it('rejects unknown values and disallowed licenses once verified', () => {
    const errors = checkEntry({ ...verified, source: 'unknown', license: 'CC-BY-NC-4.0' });
    expect(errors).toContain('public/sounds/pocket-hit.ogg: verified entry has unknown "source"');
    expect(errors).toContain(
      'public/sounds/pocket-hit.ogg: license "CC-BY-NC-4.0" is not in the allowed list',
    );
  });

  it('allows unknown values while the entry is pending', () => {
    expect(checkEntry({ ...verified, license: 'unknown', status: 'pending' })).toEqual([]);
  });

  it('finds unlisted, missing and duplicated files', () => {
    const manifest: AssetManifest = {
      schemaVersion: 1,
      scanned: ['public'],
      ignored: ['public/.gitkeep'],
      assets: [verified, verified, { ...verified, file: 'public/gone.ogg' }],
    };
    const report = checkManifest(manifest, [verified.file, 'public/new.png', 'public/.gitkeep']);
    expect(report.errors).toEqual([
      'public/sounds/pocket-hit.ogg: listed 2 times',
      'public/new.png: not in the manifest',
      'public/gone.ogg: listed but the file does not exist',
    ]);
  });
});

describe('assets/licenses.json', () => {
  const manifest = JSON.parse(
    readFileSync(join(ROOT, 'assets', 'licenses.json'), 'utf8'),
  ) as AssetManifest;
  const files = manifest.scanned.flatMap(listFiles);
  const report = checkManifest(manifest, files);

  it('lists every file in assets/, public/ and src/assets/ with complete data', () => {
    expect(report.errors).toEqual([]);
  });

  it('reports files whose origin is still pending', () => {
    if (report.pending.length > 0) {
      console.warn(
        `[asset-manifest] ${report.pending.length} file(s) still need origin and license:\n  ` +
          report.pending.join('\n  '),
      );
    }
    expect(Array.isArray(report.pending)).toBe(true);
  });
});
