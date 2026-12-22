export { Checkpoint, type CheckpointStore } from './checkpoints.js';
import { InterestGrid, TickHistory } from './history.js';
export { InterestGrid, TickHistory };
import {
  encode,
  move,
  parseClient,
  type ClientMessage,
  type Controller,
  type EntityState,
  type Motion,
  type ServerMessage,
} from './protocol.js';
import type { Profiler } from './performance.js';
export interface Connection {
  send(frame: string): void;
  close(): void;
  readonly buffered: number;
}
export interface Game {
  control?: Controller;
  /** A non-movement game may authorize actions and broadcast semantic events. */
  action?(seat: number, data: unknown): boolean;
  state?(): unknown;
  dispose?(): void;
}
export interface RoomOptions {
  capacity: number;
  radius?: number;
  historyTicks?: number;
  requireReady?: boolean;
  /** Private rooms can only be joined with their creation secret. */
  create(emit: (value: unknown) => void): Game;
}
type Peer = {
  link?: Connection;
  state: EntityState;
  seat: number;
  ticket: string;
  expires: number;
  seq: number;
  ack: number;
  queue: Motion[];
  sent: Map<number, string>;
  base: number;
  lastAction: number;
  ready: boolean;
};
type Room = {
  history?: TickHistory;
  grid: InterestGrid<Peer>;
  peers: Set<Peer>;
  game: Game;
  config: RoomOptions;
  secret?: string;
  sealed: boolean;
};
type Login = Extract<ClientMessage, { type: 'hello' }>;
export class Authority {
  private rooms = new Map<string, Room>();
  private clients = new Map<Connection, { room: Room; peer: Peer }>();
  private id = 0;
  tick = 0;
  constructor(
    readonly options: {
      room?: (name: string) => RoomOptions | undefined;
      hz?: number;
      replicate?: number;
      grace?: number;
      maxRooms?: number;
      profile?: Profiler;
    } = {},
  ) {
    if (
      ![10, 20, 30, 60].includes(this.hz) ||
      !(this.replicate >= 1 && this.replicate <= this.hz) ||
      !Number.isInteger(this.replicate) ||
      !Number.isInteger(this.grace) ||
      this.grace < 0 ||
      this.grace > 3600 ||
      !Number.isInteger(this.maxRooms) ||
      this.maxRooms < 1 ||
      this.maxRooms > 256
    )
      throw RangeError('Authority config');
  }
  get hz() {
    return this.options.hz ?? 30;
  }
  get replicate() {
    return this.options.replicate ?? this.hz;
  }
  get grace() {
    return this.options.grace ?? this.hz * 10;
  }
  get maxRooms() {
    return this.options.maxRooms ?? 32;
  }
  get connections() {
    return this.clients.size;
  }
  get roomCount() {
    return this.rooms.size;
  }
  private send(c: Connection, m: ServerMessage, identical?: Map<string, string>) {
    try {
      if (c.buffered > 131072) throw Error('Backpressure');
      const start = this.options.profile?.enabled ? performance.now() : undefined;
      // The cache belongs to one room and one tick. Peers only share a frame
      // if their ordered interest set, removals, baseline and input ack match.
      const key =
        identical && 'entities' in m
          ? [
              m.type,
              m.base,
              m.ack,
              m.entities.map((e) => e.id).join(','),
              m.removed.join(','),
            ].join('|')
          : undefined;
      let data = key === undefined ? undefined : identical!.get(key);
      if (data === undefined) {
        data = encode(m);
        if (key !== undefined) identical!.set(key, data);
      }
      if (data.length > 65536) throw Error('Frame size');
      if (start !== undefined)
        this.options.profile!.record('server.serialize', performance.now() - start);
      c.send(data);
    } catch {
      this.disconnect(c);
      c.close();
    }
  }
  private reject(c: Connection, code: string) {
    this.send(c, { type: 'error', code });
    return false;
  }
  private hello(c: Connection, m: Login) {
    if (this.clients.has(c) || this.clients.size >= 256) return this.reject(c, 'capacity');
    let name = m.room;
    if (name === 'auto' && !m.ticket) {
      if (m.secret || m.create) return this.reject(c, 'private');
      name =
        Array.from(this.rooms).find(
          ([key, r]) =>
            key.startsWith('auto-') && !r.secret && !r.sealed && r.peers.size < r.config.capacity,
        )?.[0] ?? 'auto-' + (this.id + 1);
    }
    let room = this.rooms.get(name);
    if (room && m.create) return this.reject(c, 'occupied');
    if (!room) {
      if (m.ticket) return this.reject(c, 'expired');
      if (this.rooms.size >= this.maxRooms || (m.secret && !m.create))
        return this.reject(c, 'unavailable');
      const config: RoomOptions | undefined = this.options.room
        ? this.options.room(name)
        : { capacity: 32, create: () => ({}) };
      if (
        !config ||
        !Number.isInteger(config.capacity) ||
        config.capacity < 1 ||
        config.capacity > 256 ||
        (config.radius !== undefined && !(config.radius >= 0 && Number.isFinite(config.radius))) ||
        (config.historyTicks !== undefined &&
          (!Number.isInteger(config.historyTicks) ||
            config.historyTicks < 1 ||
            config.historyTicks > 120))
      )
        return this.reject(c, 'unavailable');
      const peers = new Set<Peer>();
      const game = config.create((data) => {
        for (const peer of peers)
          if (peer.link) this.send(peer.link, { type: 'event', tick: this.tick, data });
      });
      room = {
        config,
        peers,
        game,
        secret: m.secret,
        sealed: false,
        grid: new InterestGrid((config.radius ?? 32) + 2),
        history: config.historyTicks ? new TickHistory(config.historyTicks) : undefined,
      };
      this.rooms.set(name, room);
    }
    if (room.sealed) return this.reject(c, 'ended');
    let peer: Peer;
    if (m.ticket) {
      const found = [...room.peers].find(
        (p) => p.ticket === m.ticket && !p.link && p.expires > this.tick,
      );
      if (!found) return this.reject(c, 'expired');
      peer = found;
      peer.ticket = crypto.randomUUID();
      peer.sent.clear();
      peer.base = -1;
    } else {
      if (room.secret !== m.secret || room.sealed || room.peers.size >= room.config.capacity)
        return this.reject(c, 'unavailable');
      let seat = 0;
      const seats = new Set(Array.from(room.peers, (p) => p.seat));
      while (seats.has(seat)) seat++;
      peer = {
        seat,
        ticket: crypto.randomUUID(),
        expires: 0,
        seq: 0,
        ack: 0,
        queue: [],
        sent: new Map(),
        base: -1,
        lastAction: -Infinity,
        ready: !room.config.requireReady,
        state: {
          id: ++this.id,
          x: (seat % 8) * 1.5,
          z: Math.floor(seat / 8) * 1.5,
          vx: 0,
          vz: 0,
          angle: 0,
          score: 0,
        },
      };
      room.peers.add(peer);
    }
    peer.link = c;
    this.clients.set(c, { room, peer });
    this.send(c, {
      type: 'welcome',
      ticket: peer.ticket,
      seat: peer.seat,
      id: peer.state.id,
      hz: this.hz,
      room: name,
      tick: this.tick,
    });
    if (room.game.state) this.send(c, { type: 'event', tick: this.tick, data: room.game.state() });
    this.publish(room, peer);
    return true;
  }
  rewind(name: string, id: number, requestedTick: number, allowedTicks: number) {
    return this.rooms.get(name)?.history?.sample(id, requestedTick, this.tick, allowedTicks);
  }
  receive(c: Connection, text: string) {
    const m = parseClient(text);
    if (!m) return this.reject(c, 'invalid');
    if (m.type === 'hello') return this.hello(c, m);
    const entry = this.clients.get(c);
    if (!entry) return this.reject(c, 'handshake');
    if (m.type === 'leave') {
      this.disconnect(c, true);
      c.close();
      return true;
    }
    if (m.type === 'ping') {
      this.send(c, { type: 'pong', time: m.time, tick: this.tick });
      return true;
    }
    const { peer, room } = entry;
    if (m.type === 'ready') {
      peer.ready = m.ready;
      return true;
    }
    if (!peer.ready) return this.reject(c, 'not-ready');
    if (m.seq <= peer.seq || m.seq - peer.seq > 64) return this.reject(c, 'sequence');
    if (m.type === 'action') {
      if (
        !room.game.action ||
        room.peers.size !== room.config.capacity ||
        [...room.peers].some((p) => !p.link || !p.ready) ||
        this.tick - peer.lastAction < Math.ceil(this.hz / 5)
      )
        return this.reject(c, 'not-ready');
      peer.lastAction = this.tick;
      if (!room.game.action(peer.seat, m.data)) return this.reject(c, 'forbidden');
      peer.ack = m.seq;
    } else {
      if (room.game.action) return this.reject(c, 'forbidden');
      if (peer.queue.length >= 8) return this.reject(c, 'queue');
      peer.queue.push(m);
    }
    peer.seq = m.seq;
    return true;
  }
  disconnect(c: Connection, leave = false) {
    const entry = this.clients.get(c);
    if (!entry) return;
    const { peer } = entry;
    this.clients.delete(c);
    peer.link = undefined;
    peer.expires = this.tick + (leave ? 0 : this.grace);
    peer.queue.length = 0;
    peer.ack = peer.seq;
    peer.state.vx = peer.state.vz = 0;
  }
  private publish(
    room: Room,
    p: Peer,
    cache = new Map<number, string>(),
    candidates: Iterable<Peer> = room.peers,
    identical?: Map<string, string>,
  ) {
    if (!p.link) return;
    const full = p.base < 0 || Math.floor(p.base / this.hz) !== Math.floor(this.tick / this.hz);
    const next = new Map<number, string>(),
      entities: EntityState[] = [],
      removed: number[] = [];
    for (const other of candidates) {
      const e = other.state,
        dx = e.x - p.state.x,
        dz = e.z - p.state.z;
      const radius = (room.config.radius ?? 32) + (p.sent.has(e.id) ? 2 : 0);
      if (dx * dx + dz * dz > radius * radius) continue;
      let key = cache.get(e.id);
      if (key === undefined) {
        key = [e.x, e.z, e.vx, e.vz, e.angle, e.score].join(',');
        cache.set(e.id, key);
      }
      if (full || key !== p.sent.get(e.id)) entities.push(e);
      next.set(e.id, key);
    }
    if (!full) for (const id of p.sent.keys()) if (!next.has(id)) removed.push(id);
    this.send(
      p.link,
      {
        type: full ? 'snapshot' : 'delta',
        base: full ? 0 : p.base,
        tick: this.tick,
        ack: p.ack,
        entities,
        removed,
      },
      identical,
    );
    p.sent = next;
    p.base = this.tick;
  }
  step() {
    this.tick++;
    const replicate =
      Math.floor((this.tick * this.replicate) / this.hz) !==
      Math.floor(((this.tick - 1) * this.replicate) / this.hz);
    for (const [name, room] of this.rooms) {
      for (const p of room.peers) {
        if (!p.link && p.expires <= this.tick) {
          room.peers.delete(p);
          if (room.game.action) {
            room.sealed = true;
            for (const other of room.peers)
              if (other.link) {
                this.reject(other.link, 'ended');
                other.link?.close();
              }
          }
          continue;
        }
        const input = p.queue.shift();
        if (input) {
          (room.game.control ?? move)(p.state, input, 1 / this.hz);
          p.ack = input.seq;
        } else {
          p.state.vx = p.state.vz = 0;
        }
      }
      if (!room.peers.size || room.sealed) {
        for (const p of room.peers) if (p.link) this.disconnect(p.link, true);
        room.game.dispose?.();
        this.rooms.delete(name);
        continue;
      }
      room.history?.capture(
        this.tick,
        Array.from(room.peers, (p) => p.state),
      );
      if (replicate) {
        const keys = new Map<number, string>();
        const frames = room.peers.size >= 4 ? new Map<string, string>() : undefined;
        // Small rooms have a cheaper contiguous scan. Larger rooms index once per broadcast.
        const index = room.peers.size > 32;
        if (index) room.grid.rebuild(room.peers);
        for (const p of room.peers)
          this.publish(room, p, keys, index ? room.grid.around(p.state) : room.peers, frames);
      }
    }
  }
  dispose() {
    for (const c of this.clients.keys()) c.close();
    this.clients.clear();
    for (const room of this.rooms.values()) room.game.dispose?.();
    this.rooms.clear();
  }
}
