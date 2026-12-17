/**
 * Pure timing curves and size/colour maps for the floating feedback labels.
 * Times are real milliseconds, so slow motion never stretches them.
 */

export const POP_MS = 120;
export const RISE_MS = 700;
export const FADE_MS = 250;
/** Total life. The fade overlaps the end of the rise so the whole label stays ≤ 1 s. */
export const LABEL_MS = 1000;
export const RISE_PX = 40;
/** Delay before the separate ×M multiplier appears. */
export const MULTIPLIER_DELAY_MS = 150;

export interface LabelFrame {
  scale: number;
  /** Upward offset in CSS pixels (positive = up). */
  rise: number;
  alpha: number;
  done: boolean;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;

/** Scale 0.6 → 1.15 → 1 over the pop phase (a back-out overshoot). */
export function popScale(ms: number): number {
  if (ms <= 0) return 0.6;
  if (ms >= POP_MS) return 1;
  const peakAt = POP_MS * 0.6;
  if (ms < peakAt) return 0.6 + 0.55 * easeOutCubic(ms / peakAt);
  return 1.15 - 0.15 * easeOutCubic((ms - peakAt) / (POP_MS - peakAt));
}

/** Pop, rise and fade of a score label `ms` after it was born. */
export function labelFrame(ms: number, reducedMotion = false): LabelFrame {
  const done = ms >= LABEL_MS;
  const fadeIn = clamp01(ms / POP_MS);
  const fadeOut = 1 - clamp01((ms - (LABEL_MS - FADE_MS)) / FADE_MS);
  const alpha = done ? 0 : reducedMotion ? Math.min(fadeIn, fadeOut) : fadeOut;
  if (reducedMotion) return { scale: 1, rise: 0, alpha, done };
  const rise = RISE_PX * easeOutCubic((ms - POP_MS) / RISE_MS);
  return { scale: popScale(ms), rise, alpha, done };
}

/** "¡Casi!": no bounce, a small side-to-side shake that dies out within 300 ms. */
export function shakeOffset(ms: number, reducedMotion = false, amplitude = 4): number {
  if (reducedMotion || ms <= 0 || ms >= 300) return 0;
  return amplitude * (1 - ms / 300) * Math.sin((ms / 1000) * 2 * Math.PI * 14);
}

export const STREAK_COLORS = ['#f8f6f1', '#ffc94d', '#ff9a3c'] as const;

/** Size and colour for the n-th ball of a shot (1 = first): white → gold → orange. */
export function streakStyle(n: number): { size: number; color: string } {
  const k = Math.max(1, Math.floor(n));
  const color = STREAK_COLORS[Math.min(k, STREAK_COLORS.length) - 1]!;
  return { size: Math.min(46, 28 + 5 * (k - 1)), color };
}

/** Sparks around the pocket ring: 6 for the first ball, up to 10 for long streaks. */
export function sparkCount(n: number): number {
  return Math.min(10, 6 + 2 * (Math.max(1, Math.floor(n)) - 1));
}

/** Vertical offset for the `slot`-th label stacked on the same pocket (0 = lowest). */
export function stackOffset(slot: number, size: number): number {
  return Math.max(0, slot) * Math.round(size * 1.15);
}
