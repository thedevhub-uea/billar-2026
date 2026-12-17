import { describe, expect, it } from 'vitest';
import {
  FADE_MS,
  LABEL_MS,
  POP_MS,
  RISE_MS,
  RISE_PX,
  labelFrame,
  popScale,
  shakeOffset,
  sparkCount,
  stackOffset,
  streakStyle,
} from '../../src/effects/label-motion';

describe('label timing', () => {
  it('lasts at most one second', () => {
    expect(LABEL_MS).toBeLessThanOrEqual(1000);
    expect(labelFrame(LABEL_MS).done).toBe(true);
    expect(labelFrame(LABEL_MS - 1).done).toBe(false);
  });

  it('pops 0.6 → 1.15 → 1 in the first 120 ms', () => {
    expect(popScale(0)).toBeCloseTo(0.6);
    const peak = Math.max(...Array.from({ length: 121 }, (_, ms) => popScale(ms)));
    expect(peak).toBeCloseTo(1.15, 2);
    expect(popScale(POP_MS)).toBe(1);
    expect(popScale(500)).toBe(1);
  });

  it('rises about 40 px with an ease-out after the pop', () => {
    expect(labelFrame(POP_MS).rise).toBe(0);
    const half = labelFrame(POP_MS + RISE_MS / 2).rise;
    expect(half).toBeGreaterThan(RISE_PX / 2);
    expect(labelFrame(POP_MS + RISE_MS).rise).toBeCloseTo(RISE_PX);
    expect(labelFrame(LABEL_MS - 1).rise).toBeCloseTo(RISE_PX);
  });

  it('fades out over the last 250 ms', () => {
    expect(labelFrame(LABEL_MS - FADE_MS - 1).alpha).toBe(1);
    expect(labelFrame(LABEL_MS - FADE_MS / 2).alpha).toBeCloseTo(0.5);
    expect(labelFrame(LABEL_MS).alpha).toBe(0);
  });

  it('only fades in and out with reduced motion', () => {
    for (const ms of [0, 60, 300, 800]) {
      const f = labelFrame(ms, true);
      expect(f.scale).toBe(1);
      expect(f.rise).toBe(0);
    }
    expect(labelFrame(0, true).alpha).toBe(0);
    expect(labelFrame(60, true).alpha).toBeCloseTo(0.5);
    expect(labelFrame(500, true).alpha).toBe(1);
  });
});

describe('shakeOffset', () => {
  it('shakes a few pixels and stops after 300 ms', () => {
    const offsets = Array.from({ length: 300 }, (_, ms) => shakeOffset(ms));
    expect(Math.max(...offsets.map(Math.abs))).toBeLessThanOrEqual(4);
    expect(offsets.some((o) => o > 1) && offsets.some((o) => o < -1)).toBe(true);
    expect(shakeOffset(300)).toBe(0);
    expect(shakeOffset(100, true)).toBe(0);
  });
});

describe('streak mappings', () => {
  it('goes white → gold → orange and grows with the streak', () => {
    expect(streakStyle(1).color).toBe('#f8f6f1');
    expect(streakStyle(2).color).toBe('#ffc94d');
    expect(streakStyle(3).color).toBe('#ff9a3c');
    expect(streakStyle(7).color).toBe('#ff9a3c');
    const sizes = [1, 2, 3, 4, 5].map((n) => streakStyle(n).size);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(streakStyle(99).size).toBe(46);
  });

  it('uses 6 to 10 sparks', () => {
    expect([1, 2, 3, 4, 10].map(sparkCount)).toEqual([6, 8, 10, 10, 10]);
    expect(sparkCount(0)).toBe(6);
  });

  it('stacks labels on the same pocket upwards', () => {
    expect(stackOffset(0, 30)).toBe(0);
    expect(stackOffset(1, 30)).toBe(35);
    expect(stackOffset(2, 30)).toBe(70);
  });
});
