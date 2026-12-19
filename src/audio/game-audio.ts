/**
 * Feedback sounds (potting, "¡Casi!", combos, cleared table, scratch), synthesised with
 * Web Audio so they need no files or licences.
 *
 * Mix: master -> limiter -> speakers, with sfx, ui, music and ambient buses feeding the
 * master. It shares the AudioContext that `Sound` (physics) already created after the
 * first user gesture, so the browser autoplay policy is respected. The physics sounds are
 * untouched; moving them onto the sfx bus is a later step.
 */
import type { Feedback } from '../effects/shot-tracker';
import { VoiceLimiter, comboTier, pentatonicHz } from './feedback-math';

export type BusName = 'sfx' | 'ui' | 'music' | 'ambient';

export interface MixSettings {
  volume: number;
  muted: boolean;
}

export class GameAudio {
  private ctx?: AudioContext;
  private master?: GainNode;
  readonly buses = new Map<BusName, GainNode>();
  private readonly limiter = new VoiceLimiter(6, 0.1);

  /** `context` returns the shared AudioContext once it exists. */
  constructor(private readonly context: () => AudioContext | undefined) {}

  /** Follows the volume and mute settings; call once per frame. */
  update(mix: MixSettings): void {
    if (!this.ready()) return;
    const target = mix.muted ? 0 : mix.volume;
    this.master!.gain.setTargetAtTime(target, this.ctx!.currentTime, 0.015);
  }

  play(f: Feedback): void {
    if (!this.ready()) return;
    const now = this.ctx!.currentTime;
    if (!this.limiter.allow(now)) return;
    switch (f.type) {
      case 'potted':
      case 'pocket':
        this.tone(140, now, 0.12, 'sine', 0.35);
        this.tone(pentatonicHz(f.step), now + 0.01, 0.38, 'sine', 0.3);
        this.tone(pentatonicHz(f.step) * 2, now + 0.01, 0.2, 'triangle', 0.08);
        break;
      case 'almost':
        this.tone(pentatonicHz(2), now, 0.14, 'triangle', 0.16);
        this.tone(pentatonicHz(0), now + 0.12, 0.3, 'triangle', 0.14);
        break;
      case 'scratch':
      case 'foul':
        this.glide(190, 110, now, 0.28, 0.25);
        break;
      case 'combo':
        this.combo(f.n, now);
        break;
      case 'chaos':
      case 'cleared':
        if (f.type === 'chaos') {
          this.shimmer(now + 0.3, 1.2);
          this.tone(65.4, now + 0.3, 1.4, 'sine', 0.3);
        }
        [0, 3, 5, 7].forEach((step, i) =>
          this.tone(pentatonicHz(step), now + 0.3 + i * 0.13, i === 3 ? 0.9 : 0.2, 'sawtooth', 0.1),
        );
        break;
      case 'shot':
      case 'score':
        break; // The physics layer plays the cue strike; score labels are silent.
    }
  }

  transition(event: 'cpu' | 'win' | 'lose' | 'round') {
    if (!this.ready()) return;
    const steps = { cpu: [2], win: [0, 2, 4, 7], lose: [3, 1, 0], round: [2, 5] }[event];
    const now = this.ctx!.currentTime;
    steps.forEach((step, i) => this.tone(pentatonicHz(step), now + i * 0.14, 0.25, 'sine', 0.15));
  }

  private combo(n: number, now: number): void {
    const tier = comboTier(n);
    if (tier === 0) return;
    const start = now + 0.25;
    const steps = tier === 1 ? [5, 7] : tier === 2 ? [5, 7, 9] : [5, 7, 9, 10];
    steps.forEach((step, i) => this.tone(pentatonicHz(step), start + i * 0.07, 0.3, 'sine', 0.18));
    if (tier >= 2) this.shimmer(start, 0.5 + 0.2 * tier);
    if (tier === 3) this.tone(65.4, start, 1.1, 'sine', 0.3);
  }

  private ready(): boolean {
    if (this.master) return true;
    const ctx = this.context();
    if (!ctx) return false;
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.ratio.value = 12;
    limiter.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.connect(limiter);
    for (const name of ['sfx', 'ui', 'music', 'ambient'] as const) {
      const bus = ctx.createGain();
      bus.connect(this.master);
      this.buses.set(name, bus);
    }
    return true;
  }

  private envelope(start: number, duration: number, peak: number, bus: BusName): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    g.connect(this.buses.get(bus)!);
    return g;
  }

  private tone(hz: number, start: number, duration: number, type: OscillatorType, peak: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.value = hz;
    o.connect(this.envelope(start, duration, peak, 'sfx'));
    o.start(start);
    o.stop(start + duration + 0.02);
  }

  private glide(fromHz: number, toHz: number, start: number, duration: number, peak: number) {
    const o = this.ctx!.createOscillator();
    o.frequency.setValueAtTime(fromHz, start);
    o.frequency.exponentialRampToValueAtTime(toHz, start + duration);
    o.connect(this.envelope(start, duration, peak, 'sfx'));
    o.start(start);
    o.stop(start + duration + 0.02);
  }

  /** Short bright noise burst that sits on top of bigger combos. */
  private shimmer(start: number, duration: number) {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6000;
    src.connect(hp);
    hp.connect(this.envelope(start, duration, 0.05, 'sfx'));
    src.start(start);
  }
}
