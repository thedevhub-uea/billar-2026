/**
 * 2D layer drawn over the 3D canvas: pocket rings, sparks, floating score labels,
 * "¡Casi!", the foul banner and confetti.
 *
 * It never touches the Three.js scene or the simulation. Labels are timed in real
 * milliseconds (slow motion does not stretch them). Particles live in fixed-size typed
 * arrays, so nothing is allocated per frame for them.
 */
import type { Feedback } from './shot-tracker';
import { FEEDBACK_TEXTS as T } from './strings';
import { VoiceLimiter, comboTier } from '../audio/feedback-math';
import {
  LABEL_MS,
  MULTIPLIER_DELAY_MS,
  labelFrame,
  popScale,
  shakeOffset,
  sparkCount,
  stackOffset,
  streakStyle,
} from './label-motion';

export type EffectLevel = 'off' | 'low' | 'full';
export type Projector = (pocket: number) => { x: number; y: number } | null;

const CAP = 600;
const RING_MS = 320;
const MULTIPLIER_COLOR = '#7fe3ff';
const ALMOST_COLOR = '#a9c8ff';
const FOUL_COLOR = '#ff8a70';
const CONFETTI = ['#ffc94d', '#7fe3ff', '#ff8a70', '#6fdc8c', '#f8f6f1', '#ff9a3c'];

type Kind = 'score' | 'multiplier' | 'almost' | 'banner' | 'center';
interface Label {
  kind: Kind;
  text: string;
  x: number;
  y: number;
  born: number;
  life: number;
  color: string;
  size: number;
  pocket: number;
  /** A multiplier follows its score label and sits to its right. */
  parent?: Label;
  /** Last drawn position and half width, used by a following multiplier. */
  drawnX: number;
  drawnY: number;
  half: number;
}
type Ring = { x: number; y: number; born: number; color: string };

export class FeedbackOverlay {
  readonly canvas = document.createElement('canvas');
  private readonly g = this.canvas.getContext('2d')!;
  private readonly px = new Float32Array(CAP);
  private readonly py = new Float32Array(CAP);
  private readonly vx = new Float32Array(CAP);
  private readonly vy = new Float32Array(CAP);
  private readonly age = new Float32Array(CAP);
  private readonly life = new Float32Array(CAP);
  private readonly size = new Float32Array(CAP);
  private readonly hue = new Uint8Array(CAP);
  private readonly fall = new Float32Array(CAP);
  private next = 0;
  private readonly labels: Label[] = [];
  private readonly rings: Ring[] = [];
  /** No more than three ring flashes per second (photosensitivity). */
  private readonly flashLimit = new VoiceLimiter(3, 1);
  /** Real time in milliseconds. */
  private now = 0;

  constructor(
    host: HTMLElement,
    private readonly project: Projector,
    private readonly level: () => EffectLevel,
    private readonly reducedMotion: () => boolean,
    /** Screen area the banner, combo text and confetti are centred on (default: window). */
    private readonly area: () => {
      left: number;
      top: number;
      width: number;
      height: number;
    } = () => ({
      left: 0,
      top: 0,
      width: innerWidth,
      height: innerHeight,
    }),
  ) {
    Object.assign(this.canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100dvh',
      pointerEvents: 'none',
    });
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
  }

  show(f: Feedback): void {
    const a = this.area();
    const cx = a.left + a.width / 2;
    const at = 'pocket' in f ? this.project(f.pocket) : null;
    switch (f.type) {
      case 'potted':
        if (!at) return;
        this.pocketHit(at, f.step);
        this.score(at, f.pocket, f.step, f.points, f.multiplier);
        break;
      case 'pocket':
        if (at) this.pocketHit(at, f.step);
        break;
      case 'score':
        if (at) this.score(at, f.pocket, f.step, f.points, f.multiplier);
        break;
      case 'almost':
        if (at)
          this.add(
            'almost',
            T.almost,
            at.x,
            at.y - 30,
            { size: 28, color: ALMOST_COLOR },
            f.pocket,
            900,
          );
        break;
      case 'scratch':
      case 'foul':
        this.add(
          'banner',
          f.type === 'foul' ? T.foul[f.foul] : T.scratch,
          cx,
          a.top + Math.min(118, a.height * 0.15),
          { size: 26, color: FOUL_COLOR },
          -1,
          1600,
        );
        break;
      case 'combo': {
        const tier = comboTier(f.n);
        const y = a.top + a.height * 0.3;
        this.add(
          'center',
          T.combo(f.n),
          cx,
          y,
          { size: 34 + 6 * tier, color: '#ffc94d' },
          -1,
          1400,
        );
        if (this.particlesOn()) this.burst(cx, y, 40 * tier);
        break;
      }
      case 'cleared':
      case 'chaos': {
        const chaos = f.type === 'chaos';
        const text = chaos ? T.chaos : T.cleared;
        const style = chaos ? { size: 52, color: '#ff9a3c' } : { size: 42, color: '#6fdc8c' };
        this.add('center', text, cx, a.top + a.height * 0.42, style, -1, chaos ? 2400 : 1800);
        if (this.particlesOn())
          this.confetti(this.level() === 'full' ? (chaos ? 400 : 260) : 60, a);
        break;
      }
      case 'shot':
        break;
    }
  }

  /** Ring and sparks at the pocket the moment a ball drops. */
  private pocketHit(at: { x: number; y: number }, step: number) {
    const style = streakStyle(step + 1);
    this.ring(at, style.color);
    this.sparks(at, sparkCount(step + 1), style.color);
  }

  /** +N rising from the pocket, stacked above earlier ones, with a delayed ×M. */
  private score(
    at: { x: number; y: number },
    pocket: number,
    step: number,
    points: number,
    multiplier: number,
  ) {
    const style = streakStyle(step + 1);
    const slot = this.labels.filter(
      (l) => l.kind === 'score' && l.pocket === pocket && this.now - l.born < LABEL_MS,
    ).length;
    const score = this.add('score', `+${points}`, at.x, at.y - 30, style, pocket);
    score.y -= stackOffset(slot, style.size);
    if (multiplier > 1) {
      const m = this.add(
        'multiplier',
        T.streak(multiplier),
        at.x,
        score.y,
        { size: Math.round(style.size * 0.8), color: MULTIPLIER_COLOR },
        pocket,
      );
      m.born += MULTIPLIER_DELAY_MS;
      m.parent = score;
    }
  }

  /** Advances and draws everything; `elapsed` in real seconds. */
  update(elapsed: number): void {
    const real = Math.max(0, elapsed);
    this.now += real * 1000;
    const c = this.canvas,
      g = this.g,
      ratio = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * ratio),
      h = Math.round(c.clientHeight * ratio);
    if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, c.clientWidth, c.clientHeight);
    this.drawRings();
    this.drawParticles(Math.min(real, 0.05));
    this.drawLabels();
  }

  clear(): void {
    this.labels.length = 0;
    this.rings.length = 0;
    this.life.fill(0);
  }

  private particlesOn(): boolean {
    return this.level() !== 'off' && !this.reducedMotion();
  }

  private add(
    kind: Kind,
    text: string,
    x: number,
    y: number,
    style: { size: number; color: string },
    pocket: number,
    life = LABEL_MS,
  ): Label {
    const label: Label = {
      kind,
      text,
      x,
      y,
      born: this.now,
      life,
      pocket,
      ...style,
      drawnX: x,
      drawnY: y,
      half: 0,
    };
    this.labels.push(label);
    if (this.labels.length > 24) this.labels.shift();
    return label;
  }

  private ring(at: { x: number; y: number }, color: string) {
    if (this.particlesOn() && this.flashLimit.allow(this.now / 1000))
      this.rings.push({ x: at.x, y: at.y, born: this.now, color });
  }

  private sparks(at: { x: number; y: number }, count: number, color: string) {
    if (!this.particlesOn()) return;
    const hue = Math.max(0, CONFETTI.indexOf(color));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4,
        v = 140 + Math.random() * 120;
      this.spawn(
        at.x,
        at.y,
        Math.cos(a) * v,
        Math.sin(a) * v,
        0.35 + Math.random() * 0.2,
        3,
        0,
        hue,
      );
    }
  }

  private burst(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 100 + Math.random() * 260;
      this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.5 + Math.random() * 0.4, 3, 0);
    }
  }

  private confetti(count: number, a: { left: number; top: number; width: number }) {
    for (let i = 0; i < count; i++)
      this.spawn(
        a.left + Math.random() * a.width,
        a.top - 20 - Math.random() * 200,
        (Math.random() - 0.5) * 80,
        60 + Math.random() * 120,
        3 + Math.random() * 1.5,
        4 + Math.random() * 4,
        90,
      );
  }

  private spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    size: number,
    fall: number,
    hue = -1,
  ) {
    const i = this.next;
    this.next = (this.next + 1) % CAP;
    this.px[i] = x;
    this.py[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.age[i] = 0;
    this.life[i] = life;
    this.size[i] = size;
    this.fall[i] = fall;
    this.hue[i] = hue >= 0 ? hue : Math.floor(Math.random() * CONFETTI.length);
  }

  private drawRings() {
    const g = this.g;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!;
      const t = (this.now - r.born) / RING_MS;
      if (t >= 1) {
        this.rings.splice(i, 1);
        continue;
      }
      g.globalAlpha = 0.9 * (1 - t);
      g.lineWidth = 4 * (1 - t) + 1;
      g.strokeStyle = r.color;
      g.beginPath();
      g.arc(r.x, r.y, 12 + 34 * (1 - (1 - t) ** 3), 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  private drawParticles(dt: number) {
    const g = this.g;
    for (let i = 0; i < CAP; i++) {
      if (this.life[i]! <= 0) continue;
      this.age[i]! += dt;
      if (this.age[i]! >= this.life[i]!) {
        this.life[i] = 0;
        continue;
      }
      const drag = this.fall[i]! > 0 ? 0.2 : 4;
      this.vx[i]! *= Math.exp(-drag * dt);
      this.vy[i] = (this.vy[i]! + this.fall[i]! * dt) * Math.exp(-drag * dt);
      this.px[i]! += this.vx[i]! * dt;
      this.py[i]! += this.vy[i]! * dt;
      g.globalAlpha = 1 - this.age[i]! / this.life[i]!;
      g.fillStyle = CONFETTI[this.hue[i]!]!;
      const s = this.size[i]!;
      g.fillRect(this.px[i]! - s / 2, this.py[i]! - s / 2, s, this.fall[i]! > 0 ? s * 0.5 : s);
    }
    g.globalAlpha = 1;
  }

  private drawLabels() {
    const g = this.g;
    const reduced = this.reducedMotion();
    const width = this.canvas.clientWidth;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    // Oldest first, so a multiplier is drawn after the score it follows.
    for (let i = 0; i < this.labels.length; i++) {
      const l = this.labels[i]!;
      const ms = this.now - l.born;
      if (ms >= l.life) {
        this.labels.splice(i--, 1);
        continue;
      }
      if (ms < 0) continue; // A delayed multiplier that has not appeared yet.
      let scale = 1,
        rise = 0,
        alpha: number,
        dx = 0;
      if (l.parent) {
        // The multiplier pops on its own but fades out and ends with its score.
        const parentMs = this.now - l.parent.born;
        if (parentMs >= l.parent.life) {
          this.labels.splice(i--, 1);
          continue;
        }
        scale = reduced ? 1 : popScale(ms);
        alpha = Math.min(labelFrame(ms, reduced).alpha, labelFrame(parentMs, reduced).alpha);
        if (!reduced) alpha = labelFrame(parentMs).alpha;
      } else if (l.kind === 'score') {
        ({ scale, rise, alpha } = labelFrame(ms, reduced));
      } else {
        alpha = Math.min(1, ms / 120, (l.life - ms) / 300);
        if (l.kind === 'almost') dx = shakeOffset(ms, reduced);
        if (l.kind === 'center' && !reduced) scale = labelFrame(ms).scale;
      }
      const size = Math.round(l.size * scale);
      g.font = `800 ${size}px 'Helvetica Neue', Arial, sans-serif`;
      l.half = g.measureText(l.text).width / 2;
      let x = l.x + dx,
        y = l.y - rise;
      if (l.parent) {
        x = l.parent.drawnX + l.parent.half + 6 + l.half;
        y = l.parent.drawnY;
      }
      x = Math.min(width - l.half - 6, Math.max(l.half + 6, x));
      l.drawnX = x;
      l.drawnY = y;
      this.text(l.text, x, y, size, l.color, alpha);
    }
    g.globalAlpha = 1;
  }

  /** Bold text with a thick dark outline and a soft drop shadow, no backing box. */
  private text(text: string, x: number, y: number, size: number, color: string, alpha: number) {
    const g = this.g;
    g.globalAlpha = Math.max(0, alpha);
    g.shadowColor = 'rgba(0, 0, 0, 0.55)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;
    g.lineWidth = Math.max(4, size * 0.2);
    g.strokeStyle = 'rgba(8, 14, 10, 0.92)';
    g.strokeText(text, x, y);
    g.shadowColor = 'transparent';
    g.fillStyle = color;
    g.fillText(text, x, y);
  }
}
