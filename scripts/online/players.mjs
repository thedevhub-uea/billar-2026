// Automatic players that survive connection loss exactly like the browser client.
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { applyDuelDelta } from '../../.ignite/table/duel.js';

const now = () => Math.round(performance.now());
// The two encodings may order keys differently. Only the values have to match.
const canonical = (value) =>
  value && typeof value === 'object'
    ? Array.isArray(value)
      ? value.map(canonical)
      : Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, canonical(value[k])]),
        )
    : value;

export const tally = () => ({
  matches: 0,
  shots: 0,
  drops: 0,
  recoveries: 0,
  divergences: 0,
  refused: {},
  rtt: [],
  confirm: [],
  outage: [],
  bytes: { delta: 0, full: 0 },
});
/** The caller decides how a socket is opened and shares the report that every player fills. */
export function players(report, connect) {
  const bots = [];
  /** A guest that survives connection loss exactly like the browser client. */
  class Bot {
    revision = 0;
    frames = [];
    hashes = new Map();
    constructor(label, delta) {
      Object.assign(this, { label, delta, address: '198.51.100.' + Bot.next++ });
      bots.push(this);
    }
    static next = 1;
    async connect() {
      for (let tries = 0; ; tries++) {
        try {
          return await this.open();
        } catch (e) {
          // A refused socket is expected while the container restarts.
          if (tries > 400 || e.message === 'gone') throw e;
          await wait(150);
        }
      }
    }
    async open() {
      const ws = connect(this);
      this.ws = ws;
      this.frames = [];
      this.seq = 0;
      this.lost = false;
      ws.on('message', (raw) => ws === this.ws && this.take(raw));
      ws.on('close', () => ws === this.ws && (this.lost = true));
      ws.on('error', () => {});
      await new Promise((ok, no) => ws.once('open', ok).once('close', () => no(Error('closed'))));
      this.send('login', {
        protocol: 2,
        delta: this.delta,
        identity: this.session
          ? { kind: 'resume', session: this.session }
          : { kind: 'guest', name: this.label },
      });
      const entry = await Promise.any([
        this.read('authenticated'),
        this.read('error', (m) => m.code === 'denied'),
      ]);
      // A restored backup does not know the sessions that rotated after it.
      if (entry.type === 'error') throw Error('gone');
      this.session = entry.session;
      if (this.seat) {
        this.send('recover', this.seat);
        const reply = await Promise.any([
          this.read('state', (m) => m.recovery),
          this.read('error', (m) => m.code === 'expired'),
        ]);
        if (reply.type === 'error') {
          // Only rooms with a started match are stored. A lobby does not outlive its process.
          this.seat = undefined;
          throw Error('gone');
        }
        report.recoveries++;
      }
    }
    take(raw) {
      const m = JSON.parse(raw);
      if (m.type === 'welcome') {
        this.seat = { room: m.room, ticket: m.ticket };
        this.seq = 0;
        this.invitation = m.invitation ?? this.invitation;
      }
      if (m.type === 'state' && (m.game || m.delta)) {
        if (m.delta) {
          assert.equal(m.base, this.revision, 'delta base');
          report.bytes.delta += raw.length;
          m.game = applyDuelDelta(this.game, m.delta);
          report.bytes.full += Buffer.byteLength(
            JSON.stringify({ ...m, delta: undefined, base: undefined }),
          );
        }
        this.game = m.game;
        const hash = createHash('sha256')
          .update(JSON.stringify(canonical(m.game)))
          .digest('hex');
        const known = this.hashes.get(m.revision);
        if (known && known !== hash) report.divergences++;
        this.hashes.set(m.revision, hash);
      }
      if (m.type === 'state') {
        this.revision = m.revision;
        this.ready = !m.waiting && !m.busy;
      }
      if (m.type === 'error') {
        this.refusal = m.code;
        report.refused[m.code] = (report.refused[m.code] ?? 0) + 1;
        // Every shot here is legal. Keep the first refused ones, so they can be repeated.
        if (m.code === 'command' && (report.shotsRefused ??= []).length < 3)
          report.shotsRefused.push({ game: this.game, data: this.sent });
      }
      this.frames.push(m);
      if (this.frames.length > 200) this.frames.shift();
    }
    send(type, data) {
      if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ v: 1, type, ...data }));
    }
    turn(type, data) {
      this.sent = data;
      this.send(type, { revision: this.revision, seq: ++this.seq, data });
    }
    async read(type, filter = () => true, limit = 15000) {
      for (const end = now() + limit; now() < end; await wait(4)) {
        const i = this.frames.findIndex((m) => m.type === type && filter(m));
        if (i >= 0) return this.frames.splice(i, 1)[0];
        if (this.lost) throw Error('lost');
      }
      throw Error(this.label + ' missing ' + type);
    }
    /** Reconnect as needed until the predicate holds. */
    async until(done, act) {
      for (const end = now() + 40000; ; await wait(4)) {
        if (this.lost) {
          const since = now();
          await this.connect();
          report.outage.push(now() - since);
          act?.();
        }
        if (done()) return;
        if (now() > end)
          throw Error(
            [this.label, 'stuck', this.revision, this.ready, this.game?.phase, this.refusal].join(
              ' ',
            ),
          );
      }
    }
  }
  /** One complete private match. onShot runs after each confirmed shot. */
  async function duel(a, b, n, { drops = 0.05, onShot } = {}) {
    const pair = [a, b];
    for (const p of pair) {
      p.seat = p.game = undefined;
      p.hashes.clear();
      p.revision = 0;
    }
    // A request lost with its connection has to be repeated, as a person would do.
    const config = { variant: n % 2 ? 'nine' : 'eight', style: 'chaos', category: 'private' };
    const open = () => a.send('open', { config });
    const enter = () => b.send('enter', { room: a.seat.room, invitation: a.invitation });
    await Promise.all(pair.map((p) => p.until(() => true)));
    open();
    await a.until(() => a.seat, open);
    enter();
    await b.until(() => b.seat, enter);
    await a.until(() => a.ready);
    for (const p of pair) p.turn('ready');
    await Promise.all(pair.map((p) => p.until(() => p.game)));
    while (a.game.phase !== 'game_over') {
      const actor = a.game.turn === 'player' ? a : b,
        { game } = actor,
        target = actor.revision + 1;
      let data;
      if (game.phase === 'placing') {
        const free = (z) =>
          game.physics.balls.every(
            (q) => !q.id || q.potted || Math.hypot(q.pos.x + 0.635, q.pos.z - z) > 0.058,
          );
        const z = Array.from({ length: 20 }, (_, j) => Math.ceil(j / 2) * 0.05 * (j % 2 ? 1 : -1));
        data = { place: { x: -0.635, z: z.find(free) } };
      } else
        data = {
          shot: {
            angle: game.isBreak ? 0 : (Math.random() * 2 - 1) * Math.PI,
            power: game.isBreak ? 0.85 : 0.15 + Math.random() * 0.8,
            spin: { x: Math.random() - 0.5, y: Math.random() - 0.5 },
          },
        };
      await Promise.all(pair.map((p) => p.until(() => p.ready)));
      const ping = Date.now();
      actor.send('ping', { time: ping });
      await actor
        .read('pong', (m) => m.time === ping)
        .then(
          () => report.rtt.push(Date.now() - ping),
          () => {},
        );
      const began = now();
      let interrupted = false;
      const act = () => actor.revision < target && actor.turn('action', data);
      act();
      await Promise.all(
        pair.map((p) =>
          p.until(
            () => p.revision >= target,
            () => {
              interrupted = true;
              // The other seat may still be away, so repeat once both are back.
              void (async () => {
                while (actor.revision < target && !actor.ready && !actor.lost) await wait(20);
                act();
              })();
            },
          ),
        ),
      );
      if (!interrupted) {
        const ms = now() - began;
        report.confirm.push(ms);
        // The moment of a long wait tells the service apart from other work on the machine.
        if (ms > 1000) (report.slow ??= []).push({ at: new Date().toISOString(), ms });
      }
      if (a.hashes.get(target) !== b.hashes.get(target)) report.divergences++;
      if (data.shot) {
        report.shots++;
        if (Math.random() < drops) {
          report.drops++;
          const victim = pair[Math.random() < 0.5 ? 0 : 1];
          victim.lost = true;
          victim.ws.terminate();
        }
        await Promise.all(pair.map((p) => p.until(() => true)));
        for (const p of pair) p.turn('settled');
        await onShot?.();
        await wait(900);
      }
    }
    // Leaving closes the room for both and keeps the finished result.
    await a.until(() => true);
    a.send('leave');
    await b.read('closed').catch(() => {});
    a.seat = b.seat = undefined;
    await wait(100);
    report.matches++;
  }
  return { Bot, duel, bots };
}
