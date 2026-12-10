import { describe, expect, it } from 'vitest';
import {
  AdaptiveQuality,
  QUALITY_PRESETS,
  pickInitialTier,
  type QualityDecision,
} from '../../src/render/quality';
import { labelPixels, LABEL_PX } from '../../src/render/ball-labels';

/** Feeds `seconds` of frames at `fps`, returning every decision that was not null. */
function run(q: AdaptiveQuality, fps: number, seconds: number, busyMs = 2): QualityDecision[] {
  const out: QualityDecision[] = [];
  const dt = 1 / fps;
  for (let t = 0; t < seconds; t += dt) {
    const d = q.sample(dt, busyMs);
    if (d) out.push(d);
  }
  return out;
}

describe('quality presets', () => {
  it('get cheaper from high to low', () => {
    const { low, medium, high } = QUALITY_PRESETS;
    expect(low.maxPixelRatio).toBeLessThan(medium.maxPixelRatio);
    expect(medium.maxPixelRatio).toBeLessThan(high.maxPixelRatio);
    expect(low.sphereSegments[0]).toBeLessThan(high.sphereSegments[0]);
    expect(low.ballTextureSize).toBeLessThan(high.ballTextureSize);
    expect(low.antialias).toBe(false);
    expect(low.maxPixelRatio).toBe(1);
  });
});

describe('pickInitialTier', () => {
  it('starts low on software rendering and very small machines', () => {
    expect(pickInitialTier({ gpu: 'Google SwiftShader' })).toBe('low');
    expect(pickInitialTier({ cores: 2 })).toBe('low');
    expect(pickInitialTier({ memoryGb: 2, cores: 8 })).toBe('low');
  });

  it('starts low on a classroom PC with integrated graphics and 4 cores', () => {
    expect(pickInitialTier({ gpu: 'Intel(R) UHD Graphics 620', cores: 4 })).toBe('low');
  });

  it('starts high only with a dedicated GPU and enough cores', () => {
    expect(pickInitialTier({ gpu: 'NVIDIA GeForce RTX 3060', cores: 12 })).toBe('high');
    expect(pickInitialTier({ gpu: 'NVIDIA GeForce RTX 3060', cores: 4 })).toBe('medium');
  });

  it('defaults to medium when nothing is known', () => {
    expect(pickInitialTier({})).toBe('medium');
  });
});

describe('AdaptiveQuality', () => {
  it('lowers the preset after a few seconds under 50 FPS', () => {
    const q = new AdaptiveQuality('high');
    expect(run(q, 40, 8)).toEqual(['lower']);
    expect(q.currentTier).toBe('medium');
  });

  it('ignores a short dip', () => {
    const q = new AdaptiveQuality('medium');
    run(q, 60, 5);
    expect(run(q, 40, 1)).toEqual([]);
    expect(run(q, 60, 5)).toEqual([]);
    expect(q.currentTier).toBe('medium');
  });

  it('keeps going down while still too slow, and stops at low', () => {
    const q = new AdaptiveQuality('high');
    run(q, 30, 30);
    expect(q.currentTier).toBe('low');
  });

  it('raises carefully: only after a long time at full speed with spare CPU', () => {
    const q = new AdaptiveQuality('low');
    expect(run(q, 60, 8)).toEqual([]);
    expect(run(q, 60, 10)).toEqual(['raise']);
    expect(q.currentTier).toBe('medium');
  });

  it('does not raise when our CPU work per frame is already high', () => {
    const q = new AdaptiveQuality('low');
    expect(run(q, 60, 40, 9)).toEqual([]);
  });

  it('never goes back to a preset that was too slow', () => {
    const q = new AdaptiveQuality('medium');
    run(q, 40, 8); // medium too slow → low
    expect(q.currentTier).toBe('low');
    expect(run(q, 60, 60)).toEqual([]);
    expect(q.currentTier).toBe('low');
  });

  it('ignores huge frames (tab in the background)', () => {
    const q = new AdaptiveQuality('high');
    for (let i = 0; i < 50; i++) expect(q.sample(1, 1)).toBeNull();
    expect(q.currentTier).toBe('high');
  });

  it('measures the average FPS', () => {
    const q = new AdaptiveQuality('medium');
    run(q, 30, 6);
    expect(q.fps).toBeGreaterThan(28);
    expect(q.fps).toBeLessThan(32);
  });
});

describe('ball number size', () => {
  it('never gets smaller than the readable minimum', () => {
    expect(labelPixels(4)).toBe(LABEL_PX.min);
  });

  it('follows the ball on bigger screens, up to a limit', () => {
    expect(labelPixels(36)).toBeCloseTo(36 * LABEL_PX.ofBall);
    expect(labelPixels(200)).toBe(LABEL_PX.max);
  });
});
