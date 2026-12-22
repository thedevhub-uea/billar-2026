import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, copyFileSync } from 'node:fs';
import { DatabaseSync, backup } from 'node:sqlite';
import { join, resolve, dirname } from 'node:path';
import { openStore } from './store.mjs';
import { Fault } from './fault.mjs';

const name = /^matches-[0-9TZ-]+\.sqlite$/;
export const folder = (policy) => join(policy.data, 'backups');
const stamp = (time) => new Date(time).toISOString().replace(/[:.]/g, '-');

/** Copy the open database next to it. Old copies go only after the new one is complete. */
export async function rotate(store, dir, now = Date.now(), keep = 7) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const target = join(dir, 'matches-' + stamp(now) + '.sqlite');
  const partial = target + '.partial';
  rmSync(partial, { force: true });
  await store.backup(partial);
  const copy = new DatabaseSync(partial);
  try {
    if (copy.prepare('PRAGMA quick_check').get().quick_check !== 'ok')
      throw new Fault('The new copy failed its integrity check');
  } finally {
    copy.close();
  }
  renameSync(partial, target);
  const old = readdirSync(dir)
    .filter((f) => name.test(f))
    .sort()
    .slice(0, -keep);
  for (const file of old) rmSync(join(dir, file));
  return target;
}
/** A schema change is the only write that an older release cannot undo. Copy the file first. */
export async function beforeMigration(policy, schema, now = Date.now()) {
  const live = join(policy.data, 'matches.sqlite');
  if (!existsSync(live)) return;
  const db = new DatabaseSync(live, { timeout: 1000 });
  try {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (version < 1 || version >= schema) return;
    mkdirSync(folder(policy), { recursive: true, mode: 0o700 });
    await backup(db, join(folder(policy), `schema-${version}-${stamp(now)}.sqlite`));
  } finally {
    db.close();
  }
}
/** Age in milliseconds of the newest copy, or Infinity. */
export function age(dir, now = Date.now()) {
  if (!existsSync(dir)) return Infinity;
  const last = readdirSync(dir)
    .filter((f) => name.test(f))
    .sort()
    .at(-1);
  const iso = last?.match(/^matches-(.{10})T(\d\d)-(\d\d)-(\d\d)-(\d{3}Z)\.sqlite$/);
  return iso ? now - Date.parse(`${iso[1]}T${iso[2]}:${iso[3]}:${iso[4]}.${iso[5]}`) : Infinity;
}
/** Replace the stopped database with a verified copy. The replaced file is kept beside it. */
export function restore(policy, source, validate, now = Date.now()) {
  const file = resolve(source);
  if (!existsSync(file)) throw new Fault('Backup file not found');
  const live = join(policy.data, 'matches.sqlite');
  if (existsSync(live)) {
    let locked = false;
    try {
      const db = new DatabaseSync(live, { timeout: 0 });
      try {
        db.exec('BEGIN EXCLUSIVE; ROLLBACK');
      } finally {
        db.close();
      }
    } catch (e) {
      locked = e.errcode === 5 || /locked/.test(e.message);
    }
    if (locked) throw new Fault('Stop the service first');
  }
  // Key, schema, integrity and every checkpoint are checked on a copy before touching live data.
  const trial = join(dirname(live), 'restore-' + stamp(now));
  mkdirSync(trial, { recursive: true, mode: 0o700 });
  try {
    copyFileSync(file, join(trial, 'matches.sqlite'));
    const store = openStore({ ...policy, data: trial }, validate);
    try {
      store.restore();
    } finally {
      store.close();
    }
    for (const suffix of ['', '-journal', '-wal', '-shm'])
      if (existsSync(live + suffix))
        renameSync(live + suffix, live + suffix + '.replaced-' + stamp(now));
    renameSync(join(trial, 'matches.sqlite'), live);
  } finally {
    rmSync(trial, { recursive: true, force: true });
  }
}
