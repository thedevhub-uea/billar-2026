import { z } from 'zod';
import { SessionAuthority } from '../../.ignite/sdk/sessions.js';
import { adapter, configuration, message, nickname, record } from '../duel-domain.mjs';
import { credential, roomCode, token, digest } from './identity.mjs';
import { pageSize } from './store.mjs';

export const protocol = 2;
const v = { v: z.literal(1) };
const page = z.number().int().min(0).max(999);
const config = configuration.extend({ category: z.enum(['private', 'public', 'quick', 'ranked']) });
export const stored = record.extend({
  config,
  seats: z
    .array(
      z.strictObject({
        name: nickname,
        subject: credential,
        digest: credential,
        previous: credential.optional(),
        until: z.number().int().positive(),
      }),
    )
    .length(2),
});
const login = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('guest'), name: nickname.max(10) }),
  z.strictObject({ kind: z.literal('account') }),
  z.strictObject({ kind: z.literal('resume'), session: credential }),
]);
const command = z.discriminatedUnion('type', [
  z.strictObject({
    ...v,
    type: z.literal('login'),
    protocol: z.literal(protocol),
    identity: login,
    delta: z.boolean().optional(),
  }),
  z.strictObject({ ...v, type: z.literal('open'), config }),
  z.strictObject({
    ...v,
    type: z.literal('enter'),
    room: roomCode,
    invitation: credential.optional(),
  }),
  z.strictObject({ ...v, type: z.literal('recover'), room: roomCode, ticket: credential }),
  z.strictObject({
    ...v,
    type: z.literal('rooms'),
    page,
    filter: z.enum(['all', 'eight', 'nine', 'classic', 'chaos']),
  }),
  z.strictObject({
    ...v,
    type: z.literal('history'),
    page,
    filter: z.enum(['all', 'classic', 'chaos', 'ranked', 'public', 'private', 'quick']),
  }),
  z.strictObject({ ...v, type: z.literal('ranking'), page }),
  z.strictObject({ ...v, type: z.enum(['profile', 'cancel', 'logout']) }),
]);
const gameTypes = new Set(['ping', 'leave', 'preview', 'action', 'settled', 'again', 'ready']);
const matches = (a, b) =>
  a.style === b.style && a.variant === b.variant && a.category === b.category;

export class Hub {
  clients = new Map();
  active = new Map();
  rooms = new Map();
  seats = new Map();
  queue = new Map();
  budgets = new Map();
  draining = false;
  fault = false;
  lastSweep = 0;
  registrations = [];
  counters = { logins: 0, reconnects: 0, pairings: 0, refused: 0, commits: 0, starts: 0 };
  constructor(policy, store, pool, clock = Date.now) {
    this.policy = policy;
    this.store = store;
    this.clock = clock;
    this.pool = pool;
    this.authority = new SessionAuthority({
      // Only dispatch() serializes internal commands. Public messages pass closed schemas first.
      parse: JSON.parse,
      token,
      digest,
      authorize: () => true,
      identify: (link) => link.subject,
      now: clock,
      maxRooms: policy.rooms,
      ttl: policy.ttl,
      grace: policy.grace,
      idle: policy.idle,
      game: adapter(pool, protocol),
      commit: (room, row, terminal) => {
        store.commit(room, row, terminal);
        this.counters.commits++;
        const info = this.rooms.get(room);
        if (info && row) {
          if (info.seed !== row.game.seed) this.counters.starts++;
          info.seed = row.game.seed;
          info.started = true;
        }
      },
      closed: (room) => {
        for (const [id, key] of this.seats) if (key === room) this.seats.delete(id);
        this.rooms.delete(room);
      },
    });
    for (const row of store.restore()) {
      this.authority.restore(row);
      this.rooms.set(row.room, {
        config: row.config,
        started: true,
        seed: row.game.seed,
        occupancy: 2,
        owner: row.seats[0].subject,
      });
      for (const s of row.seats) this.seats.set(s.subject, row.room);
    }
  }
  get status() {
    return {
      ...this.authority.status,
      online: this.active.size,
      queued: this.queue.size,
      maintenance: this.fault || this.store.failed || this.authority.status.maintenance,
      draining: this.draining,
    };
  }
  send(c, type, fields = {}) {
    const text = JSON.stringify({ ...fields, type, v: 1 });
    if (c.raw.buffered > 131072 || text.length > 65536) {
      c.raw.close();
      return;
    }
    c.raw.send(text);
  }
  error(c, code) {
    this.counters.refused++;
    this.send(c, 'error', { code });
    return false;
  }
  /** address identifies the network client for shared budgets. It is never stored or logged. */
  connect(raw, assertion, address) {
    const client = { raw, assertion, address, seen: this.clock() };
    this.clients.set(raw, client);
    return client;
  }
  bind(c, m) {
    if (this.draining && m.identity.kind !== 'resume') return this.error(c, 'draining');
    if (m.identity.kind !== 'resume') {
      const now = this.clock();
      this.registrations = this.registrations.filter((r) => r.time > now - 60000);
      if (
        this.registrations.length >= 60 ||
        (c.address && this.registrations.filter((r) => r.address === c.address).length >= 20)
      )
        return this.error(c, 'rate');
      this.registrations.push({ time: now, address: c.address });
    }
    const user = this.store.login(m.identity, c.assertion);
    c.assertion = undefined;
    const previous = this.active.get(user.id);
    if (previous) {
      this.disconnect(previous.raw);
      previous.raw.close();
    }
    const { id, account, label, expires, session } = user;
    c.delta = m.delta === false ? undefined : true;
    c.user = { id, account, label, expires };
    c.rotated = m.identity.kind === 'resume';
    this.active.set(id, c);
    this.counters.logins++;
    c.link = {
      subject: id,
      close: () => c.raw.close(),
      get buffered() {
        return c.raw.buffered;
      },
      send: (text) => {
        const x = JSON.parse(text);
        if (x.type === 'welcome') {
          const info = this.rooms.get(x.room) ?? { owner: id, config: c.config, occupancy: 0 };
          if (x.invitation) info.secret = x.invitation;
          if (x.seat === 1) {
            info.occupancy = 2;
            delete info.secret;
          } else info.occupancy = Math.max(1, info.occupancy);
          this.rooms.set(x.room, info);
          this.seats.set(id, x.room);
          c.room = x.room;
          if (info.config.category !== 'private') delete x.invitation;
        }
        if (x.type === 'closed') {
          c.room = undefined;
          c.seen = this.clock();
        }
        this.send(c, x.type, x);
      },
    };
    this.send(c, 'authenticated', {
      account,
      label,
      expires,
      session,
      occupied: this.seats.has(id),
    });
    return true;
  }
  dispatch(c, m) {
    return this.authority.receive(c.link, JSON.stringify({ ...m, v: 1 }));
  }
  create(c, rules) {
    c.config = rules;
    return this.dispatch(c, {
      type: 'create',
      access: '',
      config: rules,
      name: c.user.label,
      delta: c.delta,
    });
  }
  join(c, room, secret) {
    return this.dispatch(c, {
      type: 'join',
      room,
      invitation: secret,
      name: c.user.label,
      delta: c.delta,
    });
  }
  pair() {
    for (const [id, a] of this.queue) {
      for (const [other, b] of this.queue) {
        if (other === id || !matches(a.rules, b.rules)) continue;
        if (
          a.rules.category === 'ranked' &&
          Math.abs(a.rating - b.rating) >
            150 + Math.floor((this.clock() - Math.min(a.time, b.time)) / 10000) * 100
        )
          continue;
        if (this.rooms.size >= this.policy.rooms) return;
        this.queue.delete(id);
        this.queue.delete(other);
        this.send(a.c, 'found');
        this.send(b.c, 'found');
        if (!this.create(a.c, a.rules)) {
          this.error(b.c, 'capacity');
          break;
        }
        const key = a.c.room;
        if (!this.join(b.c, key, this.rooms.get(key).secret)) this.dispatch(a.c, { type: 'leave' });
        else this.counters.pairings++;
        break;
      }
    }
  }
  spend(id) {
    const now = this.clock();
    const events = (this.budgets.get(id) ?? []).filter((t) => t > now - 60000);
    if (events.length >= 12) return false;
    events.push(now);
    this.budgets.set(id, events);
    return true;
  }
  receive(raw, text) {
    const c = this.clients.get(raw);
    if (!c) return false;
    if (this.status.maintenance) return this.error(c, 'maintenance');
    try {
      const data = JSON.parse(text);
      const isGame = gameTypes.has(data?.type);
      const m = isGame ? message.parse(data) : command.parse(data);
      if (!c.user) {
        if (m.type !== 'login') return this.error(c, 'denied');
        return this.bind(c, m);
      }
      const { id, account } = c.user;
      if (c.user.expires <= this.clock() || this.active.get(id) !== c)
        return this.error(c, 'expired');
      if (c.rotated) {
        this.store.confirm(id);
        c.rotated = false;
      }
      if (m.type === 'ping') {
        // The authority retires a rotated seat ticket on the first message it sees.
        if (c.room) return this.dispatch(c, m);
        this.send(c, 'pong', { time: m.time });
        return true;
      }
      c.seen = this.clock();
      if (m.type === 'logout') {
        if (c.room) this.dispatch(c, { type: 'leave' });
        this.store.revoke(id);
        this.disconnect(raw);
        raw.close();
        return true;
      }
      if (isGame) {
        if (!c.room) return this.error(c, 'denied');
        if (this.draining && (m.type === 'again' || m.type === 'ready'))
          return this.error(c, 'draining');
        return this.dispatch(c, m);
      }
      if (m.type === 'recover') {
        if (c.room || this.seats.get(id) !== m.room) return this.error(c, 'expired');
        const ok = this.dispatch(c, {
          type: 'resume',
          room: m.room,
          ticket: m.ticket,
          delta: c.delta,
        });
        if (ok) this.counters.reconnects++;
        return ok;
      }
      if (c.room) return this.error(c, 'phase');
      if (m.type === 'cancel') {
        this.queue.delete(id);
        this.send(c, 'cancelled');
        return true;
      }
      if (m.type === 'profile') {
        this.send(c, 'profile', { stats: this.store.profile(id) });
        return true;
      }
      if (['rooms', 'history', 'ranking'].includes(m.type)) {
        let rows;
        if (m.type === 'rooms') {
          rows = [];
          for (const [room, r] of this.rooms) {
            if (r.config.category !== 'public' || r.started || !this.active.get(r.owner)?.room)
              continue;
            if (m.filter !== 'all' && m.filter !== r.config.style && m.filter !== r.config.variant)
              continue;
            rows.push({ room, config: r.config, occupancy: r.occupancy });
          }
          rows = rows.slice(m.page * pageSize);
        } else
          rows =
            m.type === 'ranking'
              ? this.store.ranking(m.page)
              : this.store.history(id, m.page, m.filter);
        this.send(c, m.type, {
          rows: rows.slice(0, pageSize),
          page: m.page,
          more: rows.length > pageSize,
          filter: m.filter,
        });
        return true;
      }
      if (this.draining) return this.error(c, 'draining');
      if (m.type === 'login') return this.error(c, 'invalid');
      if (this.seats.has(id) || this.queue.has(id)) return this.error(c, 'occupied');
      if (!this.spend(id)) return this.error(c, 'rate');
      if (m.type === 'enter') {
        if (c.user.expires - this.clock() < this.policy.ttl) return this.error(c, 'expired');
        const r = this.rooms.get(m.room);
        const open = r?.config.category === 'public';
        if (
          !r ||
          !r.secret ||
          !this.active.get(r.owner)?.room ||
          (!open &&
            (r.config.category !== 'private' ||
              !m.invitation ||
              digest(m.invitation) !== digest(r.secret)))
        )
          return this.error(c, 'denied');
        return this.join(c, m.room, r.secret);
      }
      if (m.type !== 'open') return this.error(c, 'invalid');
      if (c.user.expires - this.clock() < this.policy.ttl) return this.error(c, 'expired');
      if (this.rooms.size >= this.policy.rooms) return this.error(c, 'capacity');
      if (m.config.category === 'ranked' && !account) return this.error(c, 'denied');
      if (m.config.category === 'quick' || m.config.category === 'ranked') {
        this.queue.set(id, {
          c,
          time: this.clock(),
          rules: m.config,
          rating: this.store.profile(id).rating,
        });
        this.send(c, 'searching');
        this.pair();
        return true;
      }
      return this.create(c, m.config);
    } catch {
      return this.error(c, this.status.maintenance ? 'maintenance' : c.user ? 'invalid' : 'denied');
    }
  }
  disconnect(raw) {
    const c = this.clients.get(raw);
    this.clients.delete(raw);
    if (!c?.user) return;
    const { id } = c.user;
    if (this.active.get(id) !== c) return;
    this.queue.delete(id);
    this.active.delete(id);
    this.authority.disconnect(c.link);
  }
  step() {
    const now = this.clock();
    try {
      this.authority.step();
      for (const [id, c] of this.active) {
        const unused = !c.room && !this.queue.has(id) && now - c.seen > this.policy.idle.lobby;
        if (c.user.expires > now && !unused) continue;
        this.error(c, unused ? 'idle' : 'expired');
        this.disconnect(c.raw);
        c.raw.close();
      }
      for (const [id, q] of this.queue)
        if (now - q.time > 120000 || this.draining) {
          this.queue.delete(id);
          this.send(q.c, 'cancelled');
        }
      if (!this.draining && !this.status.maintenance && this.queue.size > 1) this.pair();
      if (now - this.lastSweep > 60000) {
        this.store.purge();
        for (const [id, list] of this.budgets)
          if (list.at(-1) < now - 60000) this.budgets.delete(id);
        this.lastSweep = now;
      }
    } catch {
      this.fault = true;
    }
  }
  dispose() {
    this.authority.dispose();
    this.clients.clear();
    this.queue.clear();
    this.active.clear();
    this.rooms.clear();
    this.seats.clear();
  }
}
