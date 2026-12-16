/**
 * Pure rules for the asset license manifest (assets/licenses.json, RNF-16).
 * Kept free of file-system access so they can be unit tested with plain data.
 */

export const REQUIRED_FIELDS = [
  'file',
  'kind',
  'author',
  'source',
  'license',
  'obtained',
  'modifications',
  'attribution',
  'status',
] as const;

/** SPDX identifiers we accept for anything shipped with the game. */
export const ALLOWED_LICENSES = [
  'CC0-1.0',
  'CC-BY-4.0',
  'CC-BY-3.0',
  'OFL-1.1',
  'MIT',
  'Apache-2.0',
  'LicenseRef-OwnWork',
] as const;

export type AssetStatus = 'verified' | 'pending';

export interface AssetEntry {
  file: string;
  kind: string;
  author: string;
  source: string;
  license: string;
  obtained: string;
  modifications: string;
  attribution: string;
  addedIn?: string;
  status: AssetStatus;
}

export interface AssetManifest {
  schemaVersion: number;
  scanned: string[];
  ignored: string[];
  assets: AssetEntry[];
}

export interface ManifestReport {
  /** Problems that must block the merge. */
  errors: string[];
  /** Files still waiting for their origin and license (status "pending"). */
  pending: string[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Checks one manifest entry in isolation. */
export function checkEntry(entry: Partial<AssetEntry>): string[] {
  const label = entry.file ?? '<no file>';
  const errors: string[] = [];
  for (const field of REQUIRED_FIELDS) {
    const value = entry[field];
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`${label}: missing field "${field}"`);
    }
  }
  if (errors.length > 0) return errors;

  if (entry.status === 'verified') {
    for (const field of REQUIRED_FIELDS) {
      if (entry[field] === 'unknown')
        errors.push(`${label}: verified entry has unknown "${field}"`);
    }
    if (!(ALLOWED_LICENSES as readonly string[]).includes(entry.license!)) {
      errors.push(`${label}: license "${entry.license}" is not in the allowed list`);
    }
    if (!DATE.test(entry.obtained!)) {
      errors.push(`${label}: "obtained" must be YYYY-MM-DD`);
    }
  } else if (entry.status !== 'pending') {
    errors.push(`${label}: status must be "verified" or "pending"`);
  }
  return errors;
}

/**
 * Compares the manifest with the files actually present in the scanned folders.
 * `files` are repository-relative paths with forward slashes.
 */
export function checkManifest(manifest: AssetManifest, files: readonly string[]): ManifestReport {
  const errors: string[] = [];
  const listed = new Map<string, number>();
  for (const entry of manifest.assets) {
    listed.set(entry.file, (listed.get(entry.file) ?? 0) + 1);
    errors.push(...checkEntry(entry));
  }
  for (const [file, count] of listed) {
    if (count > 1) errors.push(`${file}: listed ${count} times`);
  }

  const ignored = new Set(manifest.ignored);
  const present = new Set(files);
  for (const file of files) {
    if (!ignored.has(file) && !listed.has(file)) errors.push(`${file}: not in the manifest`);
  }
  for (const file of listed.keys()) {
    if (!present.has(file)) errors.push(`${file}: listed but the file does not exist`);
  }
  for (const file of ignored) {
    if (!present.has(file)) errors.push(`${file}: ignored but the file does not exist`);
  }

  const pending = manifest.assets.filter((a) => a.status === 'pending').map((a) => a.file);
  return { errors, pending };
}
