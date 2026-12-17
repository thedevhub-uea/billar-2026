import { describe, expect, it } from 'vitest';
import {
  STREAK_ROOT_HZ,
  VoiceLimiter,
  comboTier,
  pentatonicHz,
  pitchJitter,
  speedGain,
} from '../../src/audio/feedback-math';

describe('pentatonicHz', () => {
  it('walks C D E G A and then the next octave', () => {
    const semis = [0, 2, 4, 7, 9, 12].map((s) => STREAK_ROOT_HZ * 2 ** (s / 12));
    semis.forEach((hz, step) => expect(pentatonicHz(step)).toBeCloseTo(hz, 6));
  });

  it('clamps negative and fractional steps', () => {
    expect(pentatonicHz(-3)).toBe(STREAK_ROOT_HZ);
    expect(pentatonicHz(1.9)).toBeCloseTo(pentatonicHz(1), 9);
  });
});

describe('comboTier', () => {
  it('follows the single, double, triple and four-or-more steps', () => {
    expect([0, 1, 2, 3, 4, 9].map(comboTier)).toEqual([0, 0, 1, 2, 3, 3]);
  });
});

describe('speedGain', () => {
  it('rises on a log curve and stays inside [min, 1]', () => {
    expect(speedGain(0)).toBe(0.05);
    expect(speedGain(Number.NaN)).toBe(0.05);
    expect(speedGain(8)).toBe(1);
    expect(speedGain(50)).toBe(1);
    expect(speedGain(1)).toBeGreaterThan(speedGain(0.5));
    expect(speedGain(1) - speedGain(0.5)).toBeGreaterThan(speedGain(7) - speedGain(6.5));
  });
});

describe('pitchJitter', () => {
  it('spreads ±3 % around 1', () => {
    expect(pitchJitter(0)).toBeCloseTo(0.97);
    expect(pitchJitter(0.5)).toBeCloseTo(1);
    expect(pitchJitter(0.999999)).toBeCloseTo(1.03);
  });
});

describe('VoiceLimiter', () => {
  it('allows at most `limit` voices per window', () => {
    const v = new VoiceLimiter(3, 1);
    expect([0, 0.1, 0.2, 0.3].map((t) => v.allow(t))).toEqual([true, true, true, false]);
    expect(v.allow(1.05)).toBe(true);
  });
});
