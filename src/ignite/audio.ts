import { Vector3 as V, type PerspectiveCamera } from 'three';
import { config } from './config.ts';
import type { World, Impact, Kind } from './sim/world.ts';
import { clamp, random } from './sim/table.ts';

const tones: Record<Kind | 'chalk', [number, number, number, number]> = {
  ball: [1390, 3680, 0.054, 0.4],
  rail: [105, 340, 0.103, 0.58],
  bed: [168, 564, 0.06, 0.37],
  cue: [686, 2153, 0.102, 0.48],
  net: [102, 395, 0.18, 0.89],
  drop: [213, 320, 0.122, 0.76],
  floor: [138, 230, 0.12, 0.43],
  lip: [191, 420, 0.08, 0.51],
  chalk: [950, 1830, 0.32, 1],
};
type Continuous = { gain: GainNode; filter: BiquadFilterNode; pan: PannerNode };
export class Sound {
  ctx?: AudioContext;
  master!: GainNode;
  room!: ConvolverNode;
  noise!: AudioBuffer;
  loops = new Map<number, Continuous>();
  last = new Map<string, number>();
  private tails: number[] = [];
  constructor(private output?: { context: AudioContext; physics: GainNode; ambience: GainNode }) {}
  async start() {
    if (!window.AudioContext || config.muted) return;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const c = (this.ctx = this.output?.context ?? new AudioContext()),
      rng = random();
    this.master = c.createGain();
    this.master.gain.value = config.volume;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(this.output?.physics ?? c.destination);
    this.room = c.createConvolver();
    const ir = c.createBuffer(2, Math.floor(c.sampleRate * 0.72), c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const d = ir.getChannelData(channel);
      for (let i = 0; i < d.length; i++)
        d[i] = (rng() - 0.5) * Math.exp((-8 * i) / d.length) * (i > 700 ? 1 : 0);
    }
    this.room.buffer = ir;
    const send = c.createGain();
    send.gain.value = 0.19;
    this.room.connect(send);
    send.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rng() * 2 - 1;
    const air = c.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = 310;
    const ambient = c.createGain();
    ambient.gain.value = 0.006;
    air.connect(ambient);
    ambient.connect(this.output?.ambience ?? this.master);
    this.rustle(air);
    await c.resume();
  }
  private rustle(out: AudioNode, duration?: number) {
    const c = this.ctx!,
      s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = !duration;
    s.connect(out);
    s.start(0, Math.random());
    if (duration) s.stop(c.currentTime + duration);
  }
  private spatial(p: V, impact = false) {
    const c = this.ctx!,
      pan = c.createPanner();
    pan.panningModel = impact ? 'HRTF' : 'equalpower';
    pan.refDistance = 0.64;
    pan.rolloffFactor = 0.61;
    pan.connect(this.master);
    pan.connect(this.room);
    this.position(pan, p);
    return pan;
  }
  private position(a: AudioListener | PannerNode, p: V) {
    a.positionX.value = p.x;
    a.positionY.value = p.y;
    a.positionZ.value = p.z;
  }
  impact(e: Impact) {
    this.play(e.kind, e.p, e.impulse);
  }
  play(kind: Kind | 'chalk', p: V, impulse: number) {
    const c = this.ctx;
    if (!c || config.muted) return;
    const time = c.currentTime;
    if (time - (this.last.get(kind) ?? -1) < (kind === 'net' ? 0.047 : 0.002)) return;
    this.tails = this.tails.filter((t) => t > time);
    if (this.tails.length >= (kind === 'cue' || kind === 'drop' ? 16 : 12)) return;
    this.tails.push(time + tones[kind][2] + 0.01);
    this.last.set(kind, time);
    const pan = this.spatial(p, true);
    const [low, high, tau, hiss] = tones[kind],
      factor = (0.93 + Math.random() * 0.14) * (0.65 + 0.35 * Math.sqrt(config.rate));
    const vol = clamp(Math.sqrt(impulse), 0.015, 1.3) * (kind === 'net' ? 0.28 : 0.49);
    const envelope = (amp: number, t: number) => {
      const g = c.createGain();
      g.gain.setValueAtTime(0.00001, time);
      g.gain.linearRampToValueAtTime(amp, time + 0.0014);
      g.gain.exponentialRampToValueAtTime(0.00001, time + t);
      g.connect(pan);
      return g;
    };
    if (hiss < 1) {
      for (const [freq, scale, length] of [
        [low, 0.77, 1],
        [high, 0.62, 0.72],
        [high * 1.73, 0.27, 0.39],
      ] as const) {
        const o = c.createOscillator();
        o.frequency.setValueAtTime(freq * factor, time);
        o.frequency.exponentialRampToValueAtTime(freq * factor * 0.91, time + tau);
        o.connect(envelope(vol * (1 - hiss) * scale, tau * length));
        o.start(time);
        o.stop(time + tau + 0.01);
      }
    }
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = high * factor * 1.34;
    filter.Q.value = 0.72;
    filter.connect(envelope(vol * hiss * 1.6, tau));
    this.rustle(filter, tau);
  }
  update(cam: PerspectiveCamera, w: World) {
    const c = this.ctx;
    if (!c) return;
    const l = c.listener,
      dir = cam.getWorldDirection(new V()),
      up = new V(0, 1, 0).applyQuaternion(cam.quaternion);
    if (l.positionX) {
      this.position(l, cam.position);
      l.forwardX.value = dir.x;
      l.forwardY.value = dir.y;
      l.forwardZ.value = dir.z;
      l.upX.value = up.x;
      l.upY.value = up.y;
      l.upZ.value = up.z;
    } else {
      l.setPosition(...cam.position.toArray());
      l.setOrientation(...dir.toArray(), ...up.toArray());
    }
    this.master.gain.setTargetAtTime(config.muted ? 0 : config.volume, c.currentTime, 0.015);
    for (const b of w.balls) {
      const speed = b.active && b.supported && !config.paused ? b.v.length() : 0;
      let loop = this.loops.get(b.id);
      if (!loop && speed > 0.02) {
        const pan = this.spatial(b.p),
          gain = c.createGain(),
          filter = c.createBiquadFilter();
        gain.gain.value = 0;
        gain.connect(pan);
        filter.type = 'lowpass';
        filter.connect(gain);
        this.rustle(filter);
        loop = { gain, filter, pan };
        this.loops.set(b.id, loop);
      }
      if (!loop) continue;
      this.position(loop.pan, b.p);
      loop.filter.frequency.value = 145 + 104 * speed + 410 * clamp(b.slip);
      loop.gain.gain.setTargetAtTime(0.059 * clamp(speed, 0, 1.6), c.currentTime, 0.042);
    }
  }
}
