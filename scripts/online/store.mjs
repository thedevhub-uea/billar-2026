import { DatabaseSync, backup } from 'node:sqlite';
import { readFileSync, mkdirSync, existsSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { sessions, digest } from './identity.mjs';
import { Fault } from './fault.mjs';

export const pageSize = 5;
export const schema = 3;
export function elo(a, b, score) {
  return Math.round(24 * (score - 1 / (1 + 10 ** ((b - a) / 400))));
}

export function openStore(policy, validate, now = Date.now, migrate = true) {
  const dir = policy.data;
  if (migrate) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const path = join(dir, 'matches.sqlite');
  if (!migrate && !existsSync(path)) throw new Fault('No database here yet. Run migrate first');
  if (lstatSync(dir).isSymbolicLink() || (existsSync(path) && !lstatSync(path).isFile()))
    throw new Fault('The data directory or its database is a link');
  const db = new DatabaseSync(path, { timeout: 1000 });
  const proof = createHmac('sha256', policy.storageKey).update('installation-v2').digest();
  let failed = false;
  const sql = (q) => db.prepare(q);
  const transaction = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  const integrity = () => {
    if (
      sql('PRAGMA quick_check').get().quick_check !== 'ok' ||
      sql('PRAGMA foreign_key_check').get()
    )
      throw new Fault('The database is damaged. Restore a copy');
  };
  try {
    db.exec(
      'PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA locking_mode=EXCLUSIVE; PRAGMA synchronous=FULL;',
    );
    transaction(() => {
      const v = sql('PRAGMA user_version').get().user_version;
      if (v < 0 || v > schema || (v < schema && !migrate))
        throw new Fault('The database belongs to another release. Migrate it or restore its copy');
      if (v === 0) db.exec(readFileSync(new URL('./001.sql', import.meta.url), 'utf8'));
      if (v < 2) {
        for (const { room, body, tag } of sql('SELECT * FROM rooms').iterate()) {
          const expected = createHmac('sha256', policy.storageKey)
            .update(room)
            .update(body)
            .digest();
          if (!timingSafeEqual(expected, Buffer.from(tag, 'hex')))
            throw new Fault('A stored match failed its signature check');
        }
        db.exec(readFileSync(new URL('./002.sql', import.meta.url), 'utf8'));
        sql('INSERT INTO installation VALUES(1,?)').run(proof);
      }
      if (v < 3) db.exec(readFileSync(new URL('./003.sql', import.meta.url), 'utf8'));
      if (!timingSafeEqual(sql('SELECT proof FROM installation WHERE id=1').get().proof, proof))
        throw new Fault('IGNITE_STORAGE_KEY is not the key that created this database');
    });
    integrity();
  } catch (e) {
    db.close();
    throw e;
  }
  const auth = sessions(db, policy, now);
  const mac = (id, body) =>
    createHmac('sha256', policy.storageKey).update(id).update(body).digest();
  const drop = sql('DELETE FROM rooms WHERE room=?');
  const save = sql('INSERT OR REPLACE INTO rooms VALUES(?,?,?)');
  const finish = sql('INSERT OR IGNORE INTO matches VALUES(?,?,?,?,?,?,?,?)');
  const player = sql('SELECT account,rating FROM players WHERE id=?');
  const add = sql('INSERT INTO results VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  const apply = sql('UPDATE players SET rating=rating+?,updated=? WHERE id=?');

  function result(row, forfeit) {
    const { game, config, seats } = row;
    if (game.phase !== 'game_over') return;
    const ids = seats.map((s) => s.subject);
    if (ids[0] === ids[1]) throw Error('Duplicate seat');
    const people = ids.map((id) => player.get(id));
    const ranked = config.category === 'ranked';
    if (people.some((p) => !p || (ranked && !p.account))) throw Error('Invalid participants');
    const id = digest(row.room + ':' + game.seed);
    const date = now();
    if (
      !finish.run(
        id,
        game.variant,
        game.style,
        config.category,
        row.started,
        date,
        row.revision,
        Number(forfeit),
      ).changes
    )
      return;
    const outcome = game.winner === 'player' ? 1 : game.winner === 'cpu' ? -1 : 0;
    const delta = ranked ? elo(people[0].rating, people[1].rating, (outcome + 1) / 2) : 0;
    const stats = [game.sides.player, game.sides.cpu];
    for (const i of [0, 1]) {
      const s = stats[i],
        change = i ? -delta : delta;
      add.run(
        id,
        ids[i],
        ids[1 - i],
        s.score,
        stats[1 - i].score,
        s.pots,
        s.fouls,
        s.bestCombo ?? 0,
        s.bestStreak ?? 0,
        i ? -outcome : outcome,
        change,
      );
      apply.run(change, date, ids[i]);
    }
  }

  const check = (fn) => {
    try {
      return fn();
    } catch (e) {
      if (String(e.code).startsWith('ERR_SQLITE')) failed = true;
      throw e;
    }
  };
  const ledger = ' FROM results r JOIN matches m ON m.id=r.match ';
  return {
    get failed() {
      return failed;
    },
    login: (message, assertion) => check(() => transaction(() => auth.login(message, assertion))),
    revoke: (id) => check(() => auth.revoke(id)),
    confirm: (id) => check(() => auth.confirm(id)),
    commit(room, row, terminal) {
      try {
        transaction(() => {
          if (row) {
            const body = JSON.stringify(row);
            if (body.length > 262144) throw Error('Size');
            save.run(room, body, mac(room, body).toString('hex'));
            result(row, false);
          } else {
            if (terminal) result(terminal.state, terminal.forfeit);
            drop.run(room);
          }
        });
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    restore() {
      integrity();
      return transaction(() => {
        const saved = [];
        for (const { room, body, tag } of sql('SELECT * FROM rooms LIMIT ?').all(
          policy.rooms + 1,
        )) {
          if (body.length > 262144 || !timingSafeEqual(mac(room, body), Buffer.from(tag, 'hex')))
            throw new Fault('A stored match failed its signature check');
          const row = validate(JSON.parse(body));
          if (row.room !== room || row.seats.some((s) => !player.get(s.subject)))
            throw Error('Room');
          if (row.expires <= now() || row.seats.some((s) => s.until <= now())) drop.run(room);
          else saved.push(row);
        }
        if (sql('SELECT COUNT(*) AS n FROM rooms').get().n > policy.rooms) throw Error('Capacity');
        return saved;
      });
    },
    profile(id) {
      return check(() => ({
        ...player.get(id),
        ...sql(`SELECT count(*) games,coalesce(sum(outcome=1),0) wins,coalesce(sum(outcome=-1),0) losses,
        coalesce(sum(forfeit AND outcome=-1),0) abandons,coalesce(sum(pots),0) pots,coalesce(sum(fouls),0) fouls,
        coalesce(max(combo),0) combo,coalesce(max(streak),0) streak,coalesce(max(score),0) best,
        coalesce(round(avg(ended-started)/1000),0) duration${ledger}WHERE r.player=?`).get(id),
      }));
    },
    history(id, page, filter) {
      return check(() =>
        sql(`SELECT m.ended,m.ended-m.started duration,m.category,m.variant,m.style,m.forfeit,p.label rival,
        r.score,r.against,r.outcome,r.pots,r.fouls,r.combo,r.change${ledger}
        JOIN players p ON p.id=r.rival WHERE r.player=? AND (?='all' OR m.style=? OR m.category=?)
        ORDER BY m.ended DESC,m.id LIMIT ? OFFSET ?`).all(
          id,
          filter,
          filter,
          filter,
          pageSize + 1,
          page * pageSize,
        ),
      );
    },
    ranking(page) {
      return check(() =>
        sql(`SELECT row_number() OVER (ORDER BY p.rating DESC,p.id) position,p.label,p.rating,count(*) games,
        sum(outcome=1) wins,sum(outcome=-1) losses${ledger}JOIN players p ON p.id=r.player
        WHERE m.category='ranked' AND p.account=1 GROUP BY p.id ORDER BY position LIMIT ? OFFSET ?`).all(
          pageSize + 1,
          page * pageSize,
        ),
      );
    },
    purge() {
      return check(() =>
        transaction(() => {
          auth.purge();
          sql('DELETE FROM matches WHERE ended<?').run(now() - 90 * 86400000);
          // Guests without results only live as long as their session. A checkpoint keeps its players.
          sql(`DELETE FROM players WHERE (account=0 OR updated<?)
            AND NOT EXISTS(SELECT 1 FROM results WHERE player=players.id OR rival=players.id)
            AND NOT EXISTS(SELECT 1 FROM sessions WHERE player=players.id)
            AND NOT EXISTS(SELECT 1 FROM rooms WHERE instr(body,players.id))`).run(
            now() - 90 * 86400000,
          );
        }),
      );
    },
    async backup(destination) {
      integrity();
      if (existsSync(destination)) throw new Fault('The backup destination already exists');
      await backup(db, destination);
    },
    close: () => db.close(),
  };
}
