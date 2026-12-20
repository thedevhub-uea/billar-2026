import { Checkpoint } from '../.ignite/sdk/authority.js';
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  readdirSync,
  lstatSync,
} from 'node:fs';
import { join } from 'node:path';
import { Buffer } from 'node:buffer';

export function roomStore(directory, key, validate) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (lstatSync(directory).isSymbolicLink()) throw Error('Storage directory');
  const file = (id) => {
    if (!/^[a-f0-9]{12}$/.test(id)) throw Error('Room ID');
    return join(directory, id + '.json');
  };
  function checkpoint(id) {
    const path = file(id);
    const mac = (text) => createHmac('sha256', key).update(id).update(text).digest();
    return new Checkpoint(
      {
        read() {
          const stat = lstatSync(path);
          if (!stat.isFile() || stat.size > 524288) throw Error('Record size');
          const { text, tag } = JSON.parse(readFileSync(path, 'utf8'));
          if (!timingSafeEqual(mac(text), Buffer.from(tag, 'hex'))) throw Error('Invalid record');
          return text;
        },
        replace(text) {
          const temp = path + '.' + randomUUID() + '.tmp';
          writeFileSync(temp, JSON.stringify({ tag: mac(text).toString('hex'), text }), {
            mode: 0o600,
            flag: 'wx',
            flush: true,
          });
          renameSync(temp, path);
        },
      },
      1,
      (value) => {
        const row = validate(value);
        if (row.room !== id) throw Error('Wrong room');
        return row;
      },
    );
  }
  return {
    commit(id, record) {
      if (record) checkpoint(id).write(record);
      else unlinkSync(file(id));
    },
    load(max) {
      const names = readdirSync(directory).filter((name) => /^[a-f0-9]{12}\.json$/.test(name));
      const records = [];
      for (const name of names) {
        const record = checkpoint(name.slice(0, 12)).read();
        if (record.expires <= Date.now() || record.seats.some((s) => s.until <= Date.now()))
          unlinkSync(file(record.room));
        else records.push(record);
        if (records.length > max) throw Error('Room limit');
      }
      return records;
    },
  };
}
