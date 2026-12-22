import {
  encode,
  parseServer,
  Prediction,
  type ClientMessage,
  type Controller,
} from './protocol.js';
export * from './protocol.js';
export class Session {
  private socket?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;
  private pulse?: ReturnType<typeof setInterval>;
  private retries = 0;
  private stopped = false;
  private last = 0;
  private frameAt = 0;
  private ticket?: string;
  private room: string;
  private actionSeq = 0;
  seat = -1;
  prediction?: Prediction;
  status = 'idle';
  rtt = 0;
  jitter = 0;
  offset = 0;
  received = 0;
  sent = 0;
  frames = 0;
  constructor(
    readonly url: string,
    readonly options: {
      room: string;
      ticket?: string;
      create?: boolean;
      secret?: string;
      control?: Controller;
      event?: (data: unknown) => void;
      error?: (code: string) => void;
      session?: (room: string, ticket: string) => void;
    },
  ) {
    const u = new URL(url);
    if (
      u.username ||
      u.password ||
      !(
        u.protocol === 'wss:' ||
        (u.protocol === 'ws:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname))
      )
    )
      throw Error('Local or secure WebSocket required');
    this.room = options.room;
    this.ticket = options.ticket;
  }
  connect() {
    if (this.stopped || this.socket || this.retry) return;
    this.status = 'connecting';
    const socket = (this.socket = new WebSocket(this.url));
    socket.onopen = () => {
      if (this.stopped) {
        socket.close();
        return;
      }
      this.last = performance.now();
      this.send({
        type: 'hello',
        room: this.room,
        ticket: this.ticket,
        ...(!this.ticket && { secret: this.options.secret, create: this.options.create }),
      });
      this.pulse = setInterval(() => {
        if (performance.now() - this.last > 8000) socket.close();
        else this.send({ type: 'ping', time: Math.floor(performance.now()) });
      }, 1000);
    };
    socket.onclose = () => {
      clearInterval(this.pulse);
      this.socket = undefined;
      this.prediction = undefined;
      if (this.stopped) return;
      if (this.retries >= 6) {
        this.status = 'offline';
        return;
      }
      this.status = 'retry';
      this.retry = setTimeout(
        () => {
          this.retry = undefined;
          this.connect();
        },
        Math.min(4000, 200 * 2 ** this.retries++),
      );
    };
    socket.onmessage = ({ data }) => {
      if (this.stopped) return;
      const m = typeof data === 'string' ? parseServer(data) : undefined;
      if (!m) {
        this.dispose();
        return;
      }
      this.received += data.length;
      this.last = performance.now();
      if (m.type === 'error') {
        if (['expired', 'ended', 'unavailable', 'occupied', 'capacity'].includes(m.code))
          this.dispose();
        this.options.error?.(m.code);
      } else if (m.type === 'welcome') {
        this.status = 'online';
        this.retries = 0;
        this.ticket = m.ticket;
        this.room = m.room;
        this.seat = m.seat;
        this.prediction = new Prediction(m.id, m.hz, this.options.control);
        this.options.session?.(this.room, m.ticket);
      } else if (m.type === 'event') this.options.event?.(m.data);
      else if (m.type === 'pong') {
        const sample = this.last - m.time;
        this.jitter = this.rtt ? 0.8 * this.jitter + 0.2 * Math.abs(sample - this.rtt) : 0;
        this.rtt = this.rtt ? 0.8 * this.rtt + 0.2 * sample : sample;
        this.offset = (m.tick * 1000) / (this.prediction?.hz ?? 30) + sample / 2 - this.last;
      } else if (this.prediction?.apply(m)) {
        this.frames++;
        this.frameAt = this.last;
        this.actionSeq = Math.max(this.actionSeq, m.ack);
      }
    };
  }
  private send(message: ClientMessage) {
    if (this.socket?.readyState !== 1) return false;
    const data = encode(message);
    if (this.socket.bufferedAmount > 32768 || data.length > 2048) {
      this.socket.close();
      return false;
    }
    this.socket.send(data);
    this.sent += data.length;
    return true;
  }
  input(x: number, z: number) {
    const m = this.prediction?.input(x, z);
    if (m) this.send({ type: 'move', ...m });
  }
  ready(ready = true) {
    return this.send({ type: 'ready', ready });
  }
  action(data: unknown) {
    if (!this.prediction || this.prediction.tick < 0) return false;
    return this.send({ type: 'action', seq: ++this.actionSeq, data });
  }
  sample(id: number) {
    const p = this.prediction;
    if (!p) return;
    const delay = Math.min(8, 2 + Math.ceil((this.jitter * p.hz) / 1000));
    return p.sample(id, p.tick - delay + ((performance.now() - this.frameAt) * p.hz) / 1000);
  }
  dispose(leave = false) {
    if (leave) this.send({ type: 'leave' });
    this.stopped = true;
    this.status = 'closed';
    clearInterval(this.pulse);
    clearTimeout(this.retry);
    this.socket?.close();
    this.prediction = undefined;
  }
}
