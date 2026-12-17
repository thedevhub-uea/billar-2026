import { Events } from './runtime.js';
export class AudioMixer {
  readonly context = new AudioContext();
  readonly master = this.context.createGain();
  readonly effects = this.context.createGain();
  readonly music = this.context.createGain();
  private closed = false;
  private active = new Set<OscillatorNode>();
  constructor(readonly limit = 16) {
    this.master.connect(this.context.destination);
    this.effects.connect(this.master);
    this.music.connect(this.master);
  }
  async unlock() {
    if (this.closed) throw Error('Mixer disposed');
    await this.context.resume();
  }
  tone(hz: number, duration: number, volume = 0.05, pan = 0, bus = this.effects) {
    if (this.closed || this.active.size >= this.limit) return false;
    const c = this.context,
      s = c.createOscillator(),
      gain = c.createGain(),
      p = c.createStereoPanner();
    const t = c.currentTime;
    p.pan.value = Math.min(1, Math.max(-1, pan));
    s.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, duration));
    s.connect(gain).connect(p).connect(bus);
    this.active.add(s);
    s.onended = () => {
      this.active.delete(s);
      s.disconnect();
      gain.disconnect();
      p.disconnect();
    };
    s.start();
    s.stop(t + Math.max(0.03, duration));
    return true;
  }
  dispose() {
    if (this.closed) return;
    this.closed = true;
    for (const s of this.active) s.stop();
    this.active.clear();
    void this.context.close();
  }
}

export type Snapshot = { tick: number; id: number; position: [number, number, number] };
export function decodeSnapshot(packet: string): Snapshot {
  if (packet.length > 1024) throw RangeError('Packet too large');
  const value = JSON.parse(packet);
  if (
    !value ||
    ![value.tick, value.id].every((x) => Number.isSafeInteger(x) && x >= 0) ||
    !Array.isArray(value.position) ||
    value.position.length !== 3 ||
    !value.position.every(
      (x: unknown) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 1e7,
    )
  )
    throw Error('Invalid snapshot');
  return { tick: value.tick, id: value.id, position: value.position };
}

export class Replica {
  private prev?: Snapshot;
  private next?: Snapshot;
  constructor(readonly id: number) {}
  receive(packet: string) {
    const next = decodeSnapshot(packet);
    if (next.id !== this.id || (this.next && this.next.tick >= next.tick)) return false;
    this.prev = this.next;
    this.next = next;
    return true;
  }
  sample(tick: number) {
    const a = this.prev,
      b = this.next;
    if (!a || !b) return b?.position.slice();
    const t = Math.max(0, Math.min(1, (tick - a.tick) / (b.tick - a.tick)));
    return a.position.map((x, i) => x + t * (b.position[i]! - x));
  }
}
export class InputLink {
  readonly snapshots = new Events<Snapshot>();
  readonly disconnected = new Events<number>();
  private socket: WebSocket;
  constructor(url: URL) {
    if (
      url.protocol !== 'wss:' &&
      !(url.protocol === 'ws:' && ['localhost', '127.0.0.1'].includes(url.hostname))
    )
      throw Error('Use secure WebSocket');
    this.socket = new WebSocket(url);
    this.socket.onmessage = (e) => {
      if (typeof e.data !== 'string') {
        this.socket.close(4001);
        return;
      }
      let snapshot;
      try {
        snapshot = decodeSnapshot(e.data);
      } catch {
        this.socket.close(4001);
        return;
      }
      this.snapshots.emit(snapshot);
    };
    this.socket.onclose = (e) => this.disconnected.emit(e.code);
  }
  send(tick: number, x: number, z: number) {
    if (
      !Number.isSafeInteger(tick) ||
      tick < 0 ||
      ![x, z].every((v) => Number.isFinite(v) && Math.abs(v) <= 1)
    )
      throw Error('Invalid input');
    if (this.socket.readyState !== WebSocket.OPEN || this.socket.bufferedAmount > 4096)
      return false;
    this.socket.send(JSON.stringify({ tick, x, z }));
    return true;
  }
  dispose() {
    this.socket.close();
    this.snapshots.clear();
    this.disconnected.clear();
  }
}
