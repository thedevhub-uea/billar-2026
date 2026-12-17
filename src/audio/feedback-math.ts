/**
 * Pure helpers for the feedback sounds. No Web Audio here, so they run in tests.
 *
 * Streak notes follow the C major pentatonic scale (C D E G A). docs/04 section 6 also
 * says "one semitone higher"; the two contradict each other and the pentatonic reading
 * is the one implemented here.
 */

/** Semitone offsets of C D E G A inside one octave. */
export const PENTATONIC = [0, 2, 4, 7, 9] as const;

/** C5, the first note of a streak. */
export const STREAK_ROOT_HZ = 523.25;

/** Frequency of the `step`-th note of a streak (0 = root), climbing octave by octave. */
export function pentatonicHz(step: number, rootHz = STREAK_ROOT_HZ): number {
  const s = Math.max(0, Math.floor(step));
  const octave = Math.floor(s / PENTATONIC.length);
  const semitones = 12 * octave + PENTATONIC[s % PENTATONIC.length]!;
  return rootHz * 2 ** (semitones / 12);
}

/** Celebration tier for n balls in one shot (docs/04 section 6). */
export function comboTier(n: number): 0 | 1 | 2 | 3 {
  if (n >= 4) return 3;
  if (n === 3) return 2;
  if (n === 2) return 1;
  return 0;
}

/** Maps an impact speed (m/s) to a gain between `min` and 1 on a log curve. */
export function speedGain(speed: number, min = 0.05, maxSpeed = 8): number {
  if (!(speed > 0)) return min;
  const t = Math.log1p(speed) / Math.log1p(maxSpeed);
  return Math.min(1, Math.max(min, t));
}

/** Random pitch factor of ±`spread` (3 % by default) from a value in [0, 1). */
export function pitchJitter(random: number, spread = 0.03): number {
  return 1 + (random * 2 - 1) * spread;
}

/** Keeps at most `limit` start times inside the last `window` seconds. */
export class VoiceLimiter {
  private readonly starts: number[] = [];
  constructor(
    private readonly limit: number,
    private readonly window: number,
  ) {}

  /** True if a new voice may start at `time`; records it when allowed. */
  allow(time: number): boolean {
    while (this.starts.length > 0 && time - this.starts[0]! >= this.window) this.starts.shift();
    if (this.starts.length >= this.limit) return false;
    this.starts.push(time);
    return true;
  }
}
