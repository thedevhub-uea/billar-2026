/**
 * QualityManager: picks a quality preset when the game starts and adjusts it while the game
 * runs, only from the measured frame rate (see `AdaptiveQuality` in quality.ts).
 *
 * - At start: a first guess from the computer (`detectDeviceHints` + `pickInitialTier`).
 * - While running: lower when the average stays under ~50 FPS for a few seconds; raise
 *   carefully when there is plenty of headroom, never back into a tier that was too slow.
 * - Antialiasing is fixed when the WebGL context is created, so it keeps the initial value.
 */
import {
  AdaptiveQuality,
  QUALITY_PRESETS,
  pickInitialTier,
  type AdaptiveOptions,
  type DeviceHints,
  type QualitySettings,
  type QualityTier,
} from './quality';

/** What the manager needs from the view. `GameViewport` satisfies it. */
export interface QualityTarget {
  setQuality(quality: QualitySettings): void;
}

export interface QualityManagerOptions {
  /** Starting tier. Defaults to a guess from the computer. */
  initial?: QualityTier;
  /** Adjust from the measured FPS. Default true. */
  adaptive?: boolean;
  adaptiveOptions?: Partial<AdaptiveOptions>;
}

export type QualityChange = { tier: QualityTier; reason: 'lower' | 'raise' | 'manual' };

export class QualityManager {
  private readonly adaptive: AdaptiveQuality;
  private adaptiveOn: boolean;
  private tierNow: QualityTier;
  private readonly listeners = new Set<(change: QualityChange) => void>();

  constructor(
    private readonly target: QualityTarget,
    options: QualityManagerOptions = {},
  ) {
    this.tierNow = options.initial ?? pickInitialTier(detectDeviceHints());
    this.adaptiveOn = options.adaptive ?? true;
    this.adaptive = new AdaptiveQuality(this.tierNow, options.adaptiveOptions);
  }

  get tier(): QualityTier {
    return this.tierNow;
  }

  get settings(): Readonly<QualitySettings> {
    return QUALITY_PRESETS[this.tierNow];
  }

  get fps(): number {
    return this.adaptive.fps;
  }

  get busyMs(): number {
    return this.adaptive.busyMs;
  }

  get isAdaptive(): boolean {
    return this.adaptiveOn;
  }

  setAdaptive(on: boolean): void {
    this.adaptiveOn = on;
    this.adaptive.reset(this.tierNow);
  }

  /** Manual choice (settings menu). Keeps adapting from there unless adaptive is off. */
  setTier(tier: QualityTier): void {
    this.apply(tier, 'manual');
    this.adaptive.reset(tier);
  }

  onChange(listener: (change: QualityChange) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** One frame: real seconds since the last one and ms spent on our own work. */
  sample(dt: number, busyMs: number): void {
    // A hidden or background page is throttled by the browser: its FPS mean nothing.
    if (typeof document !== 'undefined' && document.hidden) return;
    const decision = this.adaptive.sample(dt, busyMs);
    if (!this.adaptiveOn || !decision) return;
    this.apply(this.adaptive.currentTier, decision);
  }

  private apply(tier: QualityTier, reason: QualityChange['reason']): void {
    if (tier === this.tierNow && reason !== 'manual') return;
    this.tierNow = tier;
    this.target.setQuality({ ...QUALITY_PRESETS[tier] });
    for (const listener of this.listeners) listener({ tier, reason });
  }
}

/**
 * What the browser says about this computer. Opens a throwaway WebGL context to read the
 * GPU name (when the browser exposes it) and closes it straight away.
 */
export function detectDeviceHints(): DeviceHints {
  const hints: DeviceHints = {};
  if (typeof navigator !== 'undefined') {
    if (navigator.hardwareConcurrency) hints.cores = navigator.hardwareConcurrency;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (memory) hints.memoryGb = memory;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    hints.mobile = window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 900;
  }
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      if (gl) {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const name: unknown = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
        if (typeof name === 'string') hints.gpu = name;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      /* No WebGL info: the adaptive part will correct the guess. */
    }
  }
  return hints;
}
