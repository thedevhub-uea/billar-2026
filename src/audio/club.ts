import { AudioMixer } from '../ignite/sdk/platform';
import { MusicClock } from '../ignite/sdk/presentation';
import { Sound } from '../ignite/audio';
import { settings as s } from '../ui/settings';

const energy = {
  menu: 0.22,
  aim: 0.31,
  thinking: 0.39,
  shot: 0.57,
  streak: 0.74,
  last: 0.92,
  win: 1,
  lose: 0.15,
  clear: 1,
};
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
// Original eight-bar electric-piano loop. Bass roots and upper voicings.
const chords = [
  [38, 53, 60, 64, 69],
  [38, 57, 60, 64, 67],
  [34, 53, 57, 62, 65],
  [36, 52, 55, 62, 67],
  [41, 57, 60, 64, 67],
  [33, 55, 60, 64, 69],
  [31, 53, 58, 62, 69],
  [33, 55, 61, 64, 70],
];
const themes = {
  click: [74],
  back: [65, 60],
  start: [50, 57, 65],
  turn: [62, 69],
  cpu: [55, 60],
  foul: [58, 52, 46],
  pot: [69, 76],
  combo: [62, 69, 72, 76, 81],
  win: [50, 57, 62, 66, 69, 74, 78],
  clear: [50, 62, 65, 69, 72, 76, 81, 86],
  lose: [57, 53, 50],
  draw: [60, 65, 60],
  round: [53, 60, 65, 69, 77],
  score: [76, 81],
  hand: [60, 64, 60],
};
class Club {
  mixer?: AudioMixer;
  physical?: Sound;
  clock = new MusicClock<keyof typeof energy>('menu', 92);
  private timer = 0;
  private muted = false;
  private paused = false;
  private instrument?: GainNode;
  private unlock = () => {
    if (!window.AudioContext) return;
    try {
      if (!this.mixer) {
        const m = (this.mixer = new AudioMixer(36));
        this.physical = new Sound({
          context: m.context,
          physics: m.bus('physics'),
          ambience: m.bus('ambience'),
        });
        this.instrument = m.context.createGain();
        this.instrument.connect(m.music);
        this.apply();
        void this.physical.start().catch(() => {});
        this.timer = window.setInterval(() => this.pulse(), 50);
      }
      if (this.mixer.context.state === 'suspended') void this.mixer.unlock().catch(() => {});
    } catch {
      this.dispose();
    }
  };
  private click = (e: Event) => {
    const el = (e.target as Element)?.closest('button,input[type=radio]');
    if (el) this.play(['back', 'pause', 'exit'].includes(el.id) ? 'back' : 'click');
  };
  init() {
    window.addEventListener('pointerdown', this.unlock);
    window.addEventListener('keydown', this.unlock);
    document.addEventListener('click', this.click);
    window.addEventListener('pagehide', this.hide);
  }
  private hide = (e: PageTransitionEvent) => {
    if (!e.persisted) this.dispose();
  };
  dispose() {
    window.clearInterval(this.timer);
    window.removeEventListener('pointerdown', this.unlock);
    window.removeEventListener('keydown', this.unlock);
    document.removeEventListener('click', this.click);
    window.removeEventListener('pagehide', this.hide);
    this.mixer?.dispose();
    this.mixer = undefined;
    this.physical = undefined;
  }
  apply(paused = this.paused, muted = this.muted) {
    this.paused = paused;
    this.muted = muted;
    const m = this.mixer;
    if (!m) return;
    const volume = (node: GainNode, n: number) =>
      node.gain.setTargetAtTime(n / 100, m.context.currentTime, 0.028);
    volume(m.master, muted ? 0 : s.master);
    if (this.instrument) volume(this.instrument, s.musicOn && !paused ? s.music : 0);
    volume(m.effects, s.effects);
    for (const name of ['ui', 'physics', 'ambience', 'rewards'] as const)
      volume(m.bus(name), paused && ['physics', 'ambience'].includes(name) ? 0 : s[name]);
  }
  play(theme: keyof typeof themes, rise = 0) {
    const m = this.mixer;
    if (!m || this.muted) return;
    const reward = ['win', 'round', 'clear', 'combo', 'pot', 'score'].includes(theme);
    const out = reward
      ? m.bus('rewards')
      : ['foul', 'lose', 'hand', 'draw'].includes(theme)
        ? m.effects
        : m.bus('ui');
    if (reward || theme === 'foul') m.duck(0.5);
    const notes = themes[theme];
    notes.forEach((note, i) => {
      const at = m.context.currentTime + i * (reward ? 0.084 : 0.057);
      m.tone(
        hz(note + Math.min(rise, 7)),
        theme === 'click' ? 0.064 : reward ? 0.43 : 0.19,
        0.089,
        0,
        out,
        { at, wave: i % 2 ? 'triangle' : 'sine', priority: true },
      );
      if (notes.length >= 5 && i % 2 === 0)
        m.tone(hz(note - 12), 0.64, 0.055, 0, out, { at, priority: true });
    });
  }
  private pulse() {
    const m = this.mixer,
      out = this.instrument;
    if (!m || !out || this.muted || this.paused || !s.musicOn || m.context.state !== 'running')
      return;
    this.clock.update(m.context.currentTime, (state, beat, time) => {
      const pulse = ((s.dynamic ? energy[state] : 0.24) * s.strength) / 75;
      const step = beat % 8,
        bar = Math.floor(beat / 8) % 8;
      const [root, ...voicing] = chords[bar]!;
      const at = time + (step % 2 ? 0.028 : 0);
      if (step === 0 || step === 5) {
        m.tone(hz(root! + (step ? 7 : 0)), step ? 0.49 : 1.55, 0.105, 0, out, {
          at,
          wave: 'triangle',
        });
        voicing.forEach((n, i) => {
          m.tone(hz(n), step ? 0.52 : 1.8, 0.044, i * 0.24 - 0.36, out, { at: at + i * 0.015 });
          m.tone(hz(n) * 2.002, 0.33, 0.011, 0.1, out, { at: at + i * 0.015 });
        });
      }
      if ((step === 3 || step === 6 || (step === 7 && bar % 2)) && pulse > 0.29)
        m.tone(hz(voicing[(step + bar) % 4]! + 12), 0.38, 0.043, -0.27, out, {
          at,
          wave: 'triangle',
        });
      if (pulse > 0.45 && (step % 4 === 0 || (step === 7 && pulse > 0.8)))
        m.tone(138, 0.19, 0.15, 0, out, { at, endHz: 38 });
      if (step % 2 && pulse > 0.33)
        m.tone(4740, 0.043, 0.009 * pulse, 0.32, out, { at, wave: 'triangle', endHz: 2900 });
    });
  }
}
export const club = new Club();
