import type { Connection } from './authority.js';

export type SessionMessage<C, A> =
  | { type: 'create'; name: string; config: C; access: string; delta?: true }
  | { type: 'join'; name: string; room: string; invitation: string; delta?: true }
  | { type: 'resume'; room: string; ticket: string; delta?: true }
  | { type: 'ping'; time: number }
  | { type: 'leave' }
  | { type: 'ready' | 'again' | 'settled'; revision: number; seq: number }
  | { type: 'action' | 'preview'; revision: number; seq: number; data: A };

export interface TurnAdapter<C, S, A> {
  start(config: C, id: string): S;
  /** Cheap eligibility check before consuming shared capacity. Resolve still validates the action. */
  canAct?(state: S, seat: number, data: A): boolean;
  resolve(state: S, seat: number, data: A): Promise<{ game: S; play?: unknown; duration?: number }>;
  canPreview?(state: S, seat: number, data: A): boolean;
  /** Resolve must preserve the previous state. Return undefined for a full snapshot. */
  delta?(before: S, after: S): unknown;
  over(state: S): boolean;
  /** Seat expected to act. The optional turn limit needs it. */
  turn?(state: S): number;
  forfeit(state: S, winner: number): S;
}
export interface StoredRoom<C, S> {
  room: string;
  config: C;
  game?: S;
  revision: number;
  started: number;
  expires: number;
  /** previous is the last ticket its holder proved to know, kept until the new one is confirmed. */
  seats: { subject?: string; name: string; digest: string; previous?: string; until: number }[];
}
interface Seat {
  subject?: string;
  delta?: boolean;
  name: string;
  digest: string;
  previous?: string;
  until: number;
  link?: Connection;
  seq: number;
  ready: boolean;
  done: boolean;
  budget?: { last: number; tokens: number };
}
type Room<C, S> = Omit<StoredRoom<C, S>, 'seats'> & {
  recovering?: boolean;
  invitation?: string;
  seats: Seat[];
  busy: boolean;
  /** Shared inactivity in milliseconds. It pauses while a seat is reserved. */
  idle: number;
  deadline: number;
  budget?: { last: number; tokens: number };
};
export interface SessionOptions<C, S, A> {
  parse(text: string): SessionMessage<C, A>;
  token(): string;
  digest(token: string): string;
  authorize(access: string): boolean;
  game: TurnAdapter<C, S, A>;
  maxRooms: number;
  ttl: number;
  grace: number;
  /** Optional inactivity limits in milliseconds. A connected seat that stalls its turn forfeits. */
  idle?: { lobby: number; turn: number };
  now?: () => number;
  identify?(link: Connection): string;
  closed?(room: string): void;
  commit?(
    room: string,
    state?: StoredRoom<C, S>,
    terminal?: { state: StoredRoom<C, S>; forfeit: boolean },
  ): void;
}

// Allow placement immediately followed by a shot. The budget survives reconnection.
function spend(owner: { budget?: { last: number; tokens: number } }, now: number) {
  const budget = (owner.budget ??= { last: now, tokens: 4 });
  budget.tokens = Math.min(4, budget.tokens + Math.max(0, now - budget.last) * 0.004);
  budget.last = now;
  if (budget.tokens < 1) return false;
  budget.tokens--;
  return true;
}

/** Two-seat turn sessions. The host supplies strict decoding, identity and durable storage. */
export class SessionAuthority<C, S, A> {
  private rooms = new Map<string, Room<C, S>>();
  private links = new Map<Connection, { room: Room<C, S>; seat: Seat }>();
  private now: () => number;
  private failed = false;
  private stepped: number;
  constructor(private options: SessionOptions<C, S, A>) {
    this.now = options.now ?? Date.now;
    this.stepped = this.now();
    const { maxRooms, grace, ttl, idle } = options;
    if (
      ![maxRooms, grace, ttl, idle?.lobby ?? 1000, idle?.turn ?? 1000].every(
        (n) => Number.isSafeInteger(n) && n > 0,
      ) ||
      (idle && !options.game.turn) ||
      maxRooms < 1 ||
      maxRooms > 128 ||
      grace < 1000 ||
      ttl < grace ||
      ttl > 86400000
    )
      throw RangeError('Room limits');
  }
  get status() {
    return { rooms: this.rooms.size, players: this.links.size, maintenance: this.failed };
  }
  get supportsDelta() {
    return !!this.options.game.delta;
  }
  restore(record: StoredRoom<C, S>) {
    if (
      this.rooms.has(record.room) ||
      this.rooms.size >= this.options.maxRooms ||
      record.seats.length !== 2 ||
      record.game === undefined
    )
      throw Error('Room record');
    const now = this.now();
    if (record.expires <= now || record.seats.some((s) => s.until <= now)) return;
    this.rooms.set(record.room, {
      ...record,
      recovering: true,
      busy: false,
      idle: 0,
      deadline: 0,
      seats: record.seats.map((s) => ({
        ...s,
        until: Math.min(s.until, now + this.options.grace),
        seq: 0,
        ready: false,
        done: true,
      })),
    });
  }
  private save(r: Room<C, S>, remove = false, forfeit = false) {
    if (!this.options.commit || r.game === undefined || this.failed) return;
    try {
      const row = {
        room: r.room,
        config: r.config,
        game: r.game,
        started: r.started,
        expires: r.expires,
        revision: r.revision,
        seats: r.seats.map(({ subject, name, digest, previous, until }) => ({
          // Strict pre-identity adapters validate the object before JSON encoding.
          ...(subject === undefined ? {} : { subject, ...(previous && { previous }) }),
          name,
          digest,
          until,
        })),
      };
      this.options.commit(
        r.room,
        remove ? undefined : row,
        remove ? { state: row, forfeit } : undefined,
      );
    } catch {
      this.failed = true;
      throw Error('Storage unavailable');
    }
  }
  private send(link: Connection | undefined, type: string, fields: object = {}) {
    if (!link) return;
    const frame = JSON.stringify({ v: 1, type, ...fields });
    if (frame.length > 131072 || link.buffered > 131072) {
      link.close();
      return;
    }
    link.send(frame);
  }
  private broadcast(r: Room<C, S>, fields: object = {}, only?: Connection, delta?: unknown) {
    const payload = {
      room: r.room,
      revision: r.revision,
      config: r.config,
      started: r.started,
      waiting: r.seats.length !== 2 || r.seats.some((s) => !s.link),
      busy: r.busy || !!r.deadline,
      // Remaining turn time. Omitted by hosts without an inactivity limit.
      left:
        this.options.idle && this.playing(r)
          ? Math.max(0, this.options.idle.turn - r.idle)
          : undefined,
      seats: r.seats.map((s) => ({ name: s.name, ready: s.ready, connected: !!s.link })),
      ...fields,
    };
    for (const s of r.seats)
      this.send(
        s.link,
        'state',
        only && s.link === only
          ? { ...payload, game: r.game, recovery: true }
          : delta !== undefined && s.delta
            ? { ...payload, game: undefined, base: r.revision - 1, delta }
            : payload,
      );
  }
  private playing(r: Room<C, S>) {
    return r.game !== undefined && !this.options.game.over(r.game);
  }
  private end(r: Room<C, S>, reason: string, loser?: Seat) {
    this.rooms.delete(r.room);
    if (loser && r.game !== undefined && this.playing(r))
      r.game = this.options.game.forfeit(r.game, 1 - r.seats.indexOf(loser));
    try {
      this.save(r, true, !!loser);
    } catch {
      reason = 'maintenance';
      loser = undefined;
    }
    this.options.closed?.(r.room);
    for (const seat of r.seats) {
      if (!seat.link) continue;
      this.links.delete(seat.link);
      this.send(seat.link, 'closed', {
        reason,
        game: this.failed ? undefined : r.game,
        forfeit: !!loser,
      });
    }
  }
  private bind(link: Connection, r: Room<C, S>, seat: Seat, invite?: string, proof?: string) {
    if (seat.link) {
      this.links.delete(seat.link);
      seat.link.close();
    }
    if (!invite && r.seats.length === 1 && r.game === undefined) {
      invite = this.options.token();
      r.invitation = this.options.digest(invite);
    }
    const ticket = this.options.token();
    seat.link = link;
    if (r.seats.every((s) => s.link)) r.recovering = false;
    seat.previous = proof;
    seat.digest = this.options.digest(ticket);
    seat.until = r.expires;
    seat.seq = 0;
    seat.done = true;
    this.links.set(link, { room: r, seat });
    this.save(r);
    this.send(link, 'welcome', {
      room: r.room,
      ticket,
      seat: r.seats.indexOf(seat),
      invitation: invite,
    });
    this.broadcast(r, {}, link);
    this.unlock(r);
    return true;
  }
  private error(link: Connection, code: string) {
    this.send(link, 'error', { code });
    return false;
  }
  receive(link: Connection, text: string): boolean {
    if (this.failed) return this.error(link, 'maintenance');
    let m: SessionMessage<C, A>;
    try {
      m = this.options.parse(text);
    } catch {
      return this.error(link, 'invalid');
    }
    const now = this.now(),
      client = this.links.get(link);
    const seatFor = (name: string): Seat => ({
      name,
      subject: this.options.identify?.(link),
      digest: '',
      until: 0,
      ready: false,
      seq: 0,
      done: true,
    });
    if (!client) {
      if (m.type === 'create') {
        if (!this.options.authorize(m.access)) return this.error(link, 'denied');
        if (this.rooms.size >= this.options.maxRooms) return this.error(link, 'capacity');
        const room = this.options.token().slice(0, 12);
        if (this.rooms.has(room)) return this.error(link, 'capacity');
        const invite = this.options.token();
        const seat = seatFor(m.name);
        seat.delta = m.delta;
        const r = {
          room,
          config: m.config,
          invitation: this.options.digest(invite),
          seats: [seat],
          started: 0,
          revision: 0,
          expires: now + this.options.ttl,
          busy: false,
          idle: 0,
          deadline: 0,
        };
        this.rooms.set(room, r);
        return this.bind(link, r, seat, invite);
      }
      if (m.type !== 'resume' && m.type !== 'join') return this.error(link, 'denied');
      const r = this.rooms.get(m.room);
      if (!r || r.expires <= now || r.seats.some((s) => s.until <= now))
        return this.error(link, 'expired');
      if (m.type === 'resume') {
        const hash = this.options.digest(m.ticket);
        const s = r.seats.find((s) => s.digest === hash || s.previous === hash);
        if (!s || s.subject !== this.options.identify?.(link)) return this.error(link, 'denied');
        s.delta = m.delta;
        return this.bind(link, r, s, undefined, hash);
      }
      if (r.seats.length >= 2) return this.error(link, 'full');
      if (this.options.identify && r.seats.some((s) => s.subject === this.options.identify?.(link)))
        return this.error(link, 'denied');
      if (r.invitation !== this.options.digest(m.invitation)) return this.error(link, 'denied');
      if (r.seats[0]!.name.toLowerCase() === m.name.toLowerCase()) return this.error(link, 'name');
      r.invitation = undefined;
      r.idle = 0;
      const s = seatFor(m.name);
      s.delta = m.delta;
      r.seats.push(s);
      return this.bind(link, r, s);
    }
    const { room: r, seat } = client;
    // Any message on this link proves that its holder received the rotated ticket.
    seat.previous = undefined;
    if (this.expire(r, now)) return false;
    if (m.type === 'ping') {
      this.send(link, 'pong', { time: m.time });
      return true;
    }
    if (m.type === 'leave') {
      this.end(r, 'left', this.playing(r) ? seat : undefined);
      return true;
    }
    if (!('seq' in m) || m.seq !== seat.seq + 1) return this.error(link, 'sequence');
    seat.seq = m.seq;
    if (m.revision !== r.revision) return this.error(link, 'revision');
    if (m.type === 'settled') {
      seat.done = true;
      this.unlock(r);
      return true;
    }
    if (r.seats.length !== 2 || r.seats.some((s) => !s.link) || r.busy)
      return this.error(link, 'waiting');
    if (m.type === 'ready' || m.type === 'again') {
      if (
        (m.type === 'ready' && r.game !== undefined) ||
        (m.type === 'again' && (r.game === undefined || !this.options.game.over(r.game)))
      )
        return this.error(link, 'phase');
      seat.ready = true;
      r.idle = 0;
      if (r.seats.every((s) => s.ready)) {
        r.game = this.options.game.start(r.config, this.options.token());
        r.revision++;
        r.started = now;
        r.deadline = 0;
        for (const s of r.seats) {
          s.ready = false;
          s.done = true;
        }
        this.save(r);
        this.broadcast(r, { game: r.game, start: true });
      } else this.broadcast(r);
      return true;
    }
    if (m.type === 'preview') {
      const index = r.seats.indexOf(seat);
      if (
        r.game === undefined ||
        r.deadline ||
        !this.options.game.canPreview?.(r.game, index, m.data)
      )
        return this.error(link, 'phase');
      this.send(r.seats[1 - index]?.link, 'preview', { revision: r.revision, data: m.data });
      return true;
    }
    if (m.type !== 'action' || r.game === undefined || r.deadline || this.options.game.over(r.game))
      return this.error(link, 'phase');
    const index = r.seats.indexOf(seat);
    if (this.options.game.canAct?.(r.game, index, m.data) === false)
      return this.error(link, 'command');
    if (!spend(seat, now) || !spend(r, now)) return this.error(link, 'rate');
    r.busy = true;
    const revision = r.revision,
      before = r.game;
    const resolve = async () => {
      try {
        const result = await this.options.game.resolve(before, index, m.data);
        if (this.rooms.get(r.room) !== r || revision !== r.revision || this.expire(r, this.now()))
          return;
        const delta = r.seats.some((s) => s.delta)
          ? this.options.game.delta?.(before, result.game)
          : undefined;
        r.game = result.game;
        r.busy = false;
        r.idle = 0;
        r.revision++;
        if (result.play) {
          r.deadline = this.now() + Math.min(90000, (result.duration ?? 0) + 15000);
          for (const s of r.seats) s.done = !s.link;
        }
        this.save(r);
        this.broadcast(r, { game: r.game, play: result.play }, undefined, delta);
      } catch {
        if (this.rooms.get(r.room) !== r) return;
        r.busy = false;
        if (this.failed) return;
        if (seat.link) this.error(seat.link, 'command');
        this.broadcast(r);
      }
    };
    void resolve();
    return true;
  }
  private unlock(r: Room<C, S>) {
    if (r.deadline && (this.now() >= r.deadline || r.seats.every((s) => s.done))) {
      r.deadline = 0;
      this.broadcast(r);
    }
  }
  disconnect(link: Connection) {
    const c = this.links.get(link);
    if (!c) return;
    this.links.delete(link);
    c.seat.link = undefined;
    c.seat.until = Math.min(c.room.expires, this.now() + this.options.grace);
    c.seat.done = true;
    c.seat.ready = false;
    this.save(c.room);
    this.broadcast(c.room);
  }
  private expire(r: Room<C, S>, now: number) {
    // The room lifetime applies to both seats. Only a disconnected seat can forfeit.
    if (this.failed || r.expires <= now) {
      this.end(r, this.failed ? 'maintenance' : 'expired');
      return true;
    }
    const absent = r.seats.find((s) => !s.link && s.until <= now);
    if (!absent) return false;
    const forfeit = !r.recovering && this.playing(r) && r.seats.some((s) => s.link);
    this.end(r, 'expired', forfeit ? absent : undefined);
    return true;
  }
  private stall(r: Room<C, S>, elapsed: number) {
    const { idle, game } = this.options;
    if (!idle) return;
    const playing = this.playing(r);
    if (playing && (r.busy || r.deadline || r.seats.some((s) => !s.link))) return;
    r.idle += elapsed;
    if (r.idle <= (playing ? idle.turn : idle.lobby)) return;
    this.end(r, 'idle', playing ? r.seats[game.turn!(r.game!)] : undefined);
  }
  step() {
    const now = this.now(),
      elapsed = Math.max(0, now - this.stepped);
    this.stepped = now;
    for (const r of this.rooms.values())
      if (!this.expire(r, now)) {
        this.unlock(r);
        this.stall(r, elapsed);
      }
  }
  dispose() {
    this.rooms.clear();
    this.links.clear();
  }
}
