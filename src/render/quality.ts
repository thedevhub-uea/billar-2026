/**
 * Graphics quality presets and the pure logic that picks one (no Three.js, no DOM).
 * QualityManager (quality-manager.ts) applies them to the renderer.
 *
 * Target: a steady 60 FPS on the classroom computers (modest CPUs, integrated graphics).
 * The game is top view (2D) only, so the presets only change things that matter there.
 */

export type QualityTier = 'low' | 'medium' | 'high';

export const QUALITY_TIERS: readonly QualityTier[] = ['low', 'medium', 'high'];

export interface QualitySettings {
  tier: QualityTier;
  /** Upper limit for `devicePixelRatio`. */
  maxPixelRatio: number;
  /** MSAA. Fixed when the renderer is created (WebGL cannot change it later). */
  antialias: boolean;
  /** Soft dark disc under each ball. */
  ballShadows: boolean;
  /** Width and height segments of the ball meshes (seen from above they are discs). */
  sphereSegments: readonly [number, number];
  /** Segments of the flat circles (pockets, pocket rims, ghost ball). */
  circleSegments: number;
  /** Width in pixels of each ball texture (height is half). */
  ballTextureSize: number;
  /** Height in pixels of the felt texture (width is double). */
  feltTextureSize: number;
  /** 'lambert' = matte shading; 'phong' = adds a small specular highlight on every ball. */
  materials: 'lambert' | 'phong';
  /** Soft glow around the luminous cushion edge. */
  glow: boolean;
}

export const QUALITY_PRESETS: Readonly<Record<QualityTier, Readonly<QualitySettings>>> = {
  low: {
    tier: 'low',
    maxPixelRatio: 1,
    antialias: false,
    ballShadows: false,
    sphereSegments: [16, 12],
    circleSegments: 24,
    ballTextureSize: 256,
    feltTextureSize: 256,
    materials: 'lambert',
    glow: false,
  },
  medium: {
    tier: 'medium',
    maxPixelRatio: 1.5,
    antialias: true,
    ballShadows: true,
    sphereSegments: [24, 16],
    circleSegments: 40,
    ballTextureSize: 512,
    feltTextureSize: 512,
    materials: 'phong',
    glow: false,
  },
  high: {
    tier: 'high',
    maxPixelRatio: 2,
    antialias: true,
    ballShadows: true,
    sphereSegments: [40, 28],
    circleSegments: 64,
    ballTextureSize: 1024,
    feltTextureSize: 1024,
    materials: 'phong',
    glow: true,
  },
};

export function lowerTier(tier: QualityTier): QualityTier | null {
  const i = QUALITY_TIERS.indexOf(tier);
  return i > 0 ? (QUALITY_TIERS[i - 1] ?? null) : null;
}

export function higherTier(tier: QualityTier): QualityTier | null {
  const i = QUALITY_TIERS.indexOf(tier);
  return i >= 0 && i < QUALITY_TIERS.length - 1 ? (QUALITY_TIERS[i + 1] ?? null) : null;
}

// ------------------------------------------------------------------ first guess

/** What the browser tells us about the computer. Every field is optional. */
export interface DeviceHints {
  /** `navigator.hardwareConcurrency`. */
  cores?: number;
  /** `navigator.deviceMemory` (GB, Chromium only). */
  memoryGb?: number;
  /** Touch device with a small screen. */
  mobile?: boolean;
  /** Unmasked WebGL renderer string, when the browser exposes it. */
  gpu?: string;
  /** `prefers-reduced-motion` or a battery saver: start cheap. */
  saveEnergy?: boolean;
}

const SOFTWARE_GPU = /swiftshader|llvmpipe|software|basic render|microsoft basic/i;
const INTEGRATED_GPU = /intel|uhd|iris|hd graphics|mali|adreno|powervr|videocore/i;
const DISCRETE_GPU = /nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\brx \d|apple m\d/i;

/**
 * Starting tier from what is known about the computer. It is only a first guess: the
 * adaptive part corrects it within a few seconds from the real frame rate.
 */
export function pickInitialTier(h: DeviceHints): QualityTier {
  const gpu = h.gpu ?? '';
  if (SOFTWARE_GPU.test(gpu)) return 'low';
  if (h.saveEnergy) return 'low';
  if ((h.cores !== undefined && h.cores <= 2) || (h.memoryGb !== undefined && h.memoryGb <= 2)) {
    return 'low';
  }
  if (h.mobile) return 'medium';
  if (DISCRETE_GPU.test(gpu) && (h.cores ?? 4) >= 6) return 'high';
  if (INTEGRATED_GPU.test(gpu) && (h.cores ?? 4) <= 4) return 'low';
  return 'medium';
}

// ------------------------------------------------------------------ adaptive part

export interface AdaptiveOptions {
  /** Go down when the average stays below this many FPS... */
  lowFps: number;
  /** ...for this many seconds. */
  lowSeconds: number;
  /** Go up only when the average stays at or above this many FPS... */
  highFps: number;
  /** ...for this many seconds... */
  highSeconds: number;
  /** ...and our own work per frame (ms of CPU) is below this, so there is headroom. */
  maxBusyMsToRaise: number;
  /** Seconds to ignore after any change (the new preset needs time to settle). */
  settleSeconds: number;
  /** Seconds covered by the moving average. */
  windowSeconds: number;
}

export const ADAPTIVE_DEFAULTS: Readonly<AdaptiveOptions> = {
  lowFps: 50,
  lowSeconds: 3,
  highFps: 58,
  highSeconds: 12,
  maxBusyMsToRaise: 5,
  settleSeconds: 3,
  windowSeconds: 1.5,
};

export type QualityDecision = 'lower' | 'raise' | null;

/**
 * Watches the frame rate and says when to change the preset. Pure: it is fed frame
 * durations and returns a decision, so it can be tested without a browser.
 *
 * - Lowers when the average FPS stays under `lowFps` for `lowSeconds`.
 * - Raises carefully: only after a long time at full speed with spare CPU time, and never
 *   back into a tier that was already too slow once in this session.
 * - Frames longer than 0.25 s (tab in the background, a breakpoint...) are ignored.
 */
export class AdaptiveQuality {
  private readonly opts: AdaptiveOptions;
  private tier: QualityTier;
  private readonly tooSlow = new Set<QualityTier>();
  private avgDt = 1 / 60;
  private avgBusy = 0;
  private filled = 0;
  private lowFor = 0;
  private highFor = 0;
  private settle: number;

  constructor(tier: QualityTier, options: Partial<AdaptiveOptions> = {}) {
    this.opts = { ...ADAPTIVE_DEFAULTS, ...options };
    this.tier = tier;
    this.settle = this.opts.settleSeconds;
  }

  get currentTier(): QualityTier {
    return this.tier;
  }

  /** Average frames per second over the last `windowSeconds`. */
  get fps(): number {
    return 1 / Math.max(this.avgDt, 1e-6);
  }

  /** Average milliseconds of our own work per frame. */
  get busyMs(): number {
    return this.avgBusy;
  }

  /**
   * One frame: `dt` = seconds since the previous frame, `busyMs` = time spent on our own
   * work (update + draw call). Returns what to do; the caller applies it.
   */
  sample(dt: number, busyMs = 0): QualityDecision {
    if (!(dt > 0) || dt > 0.25) return null;
    const k = Math.min(1, dt / this.opts.windowSeconds);
    this.avgDt += (dt - this.avgDt) * k;
    this.avgBusy += (busyMs - this.avgBusy) * k;
    this.filled += dt;
    if (this.settle > 0) {
      this.settle -= dt;
      return null;
    }
    if (this.filled < this.opts.windowSeconds) return null;

    const fps = this.fps;
    this.lowFor = fps < this.opts.lowFps ? this.lowFor + dt : 0;
    const canRaise = fps >= this.opts.highFps && this.avgBusy < this.opts.maxBusyMsToRaise;
    this.highFor = canRaise ? this.highFor + dt : 0;

    if (this.lowFor >= this.opts.lowSeconds) {
      const next = lowerTier(this.tier);
      if (!next) {
        this.lowFor = 0;
        return null;
      }
      this.tooSlow.add(this.tier);
      return this.change(next, 'lower');
    }
    if (this.highFor >= this.opts.highSeconds) {
      const next = higherTier(this.tier);
      this.highFor = 0;
      if (!next || this.tooSlow.has(next)) return null;
      return this.change(next, 'raise');
    }
    return null;
  }

  /** Tells it the tier was changed from outside (e.g. by the player in the settings). */
  reset(tier: QualityTier): void {
    this.tier = tier;
    this.lowFor = 0;
    this.highFor = 0;
    this.settle = this.opts.settleSeconds;
  }

  private change(next: QualityTier, decision: QualityDecision): QualityDecision {
    this.reset(next);
    return decision;
  }
}
