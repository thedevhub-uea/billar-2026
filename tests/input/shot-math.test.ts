import { describe, expect, it } from 'vitest';
import {
  DEFAULT_POWER_CURVE,
  MAX_SPIN_OFFSET,
  aimAngle,
  clampToTable,
  describeSpin,
  nextAimAngle,
  powerFromHold,
  spinFromPointer,
} from '../../src/input/shot-math';

describe('aimAngle', () => {
  it('uses 0 = +x and (cos, sin) on the XZ plane', () => {
    expect(aimAngle({ x: 0, z: 0 }, { x: 1, z: 0 })).toBeCloseTo(0);
    expect(aimAngle({ x: 0, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(Math.PI / 2);
    expect(aimAngle({ x: 1, z: 1 }, { x: 0, z: 1 })).toBeCloseTo(Math.PI);
    expect(aimAngle({ x: 0, z: 0 }, { x: 0, z: -2 })).toBeCloseTo(-Math.PI / 2);
  });

  it('returns null when the mouse is on the cue ball centre', () => {
    expect(aimAngle({ x: 0.3, z: 0.2 }, { x: 0.3, z: 0.2 })).toBeNull();
  });
});

describe('nextAimAngle', () => {
  it('follows the mouse directly without fine aim', () => {
    expect(nextAimAngle(0, 1, 0.5, false)).toBeCloseTo(1);
  });

  it('turns only a fraction of the mouse movement with Shift', () => {
    expect(nextAimAngle(0.2, 0.6, 0.5, true, 0.1)).toBeCloseTo(0.21);
  });

  it('takes the short way round across ±PI', () => {
    const next = nextAimAngle(Math.PI - 0.01, -Math.PI + 0.01, Math.PI - 0.01, true, 0.5);
    expect(next).toBeCloseTo(Math.PI, 5);
  });
});

describe('powerFromHold', () => {
  it('starts at the minimum, grows monotonically and caps at 1', () => {
    expect(powerFromHold(0)).toBeCloseTo(DEFAULT_POWER_CURVE.min);
    let last = -1;
    for (let t = 0; t <= 3; t += 0.05) {
      const p = powerFromHold(t);
      expect(p).toBeGreaterThanOrEqual(last);
      expect(p).toBeLessThanOrEqual(1);
      last = p;
    }
    expect(powerFromHold(DEFAULT_POWER_CURVE.fullSeconds)).toBe(1);
    expect(powerFromHold(60)).toBe(1);
  });

  it('is gentle at the start so soft shots are easy to dose', () => {
    const early = powerFromHold(0.2) - powerFromHold(0.1);
    const middle = powerFromHold(0.8) - powerFromHold(0.7);
    expect(early).toBeLessThan(middle);
  });

  it('ignores negative times', () => {
    expect(powerFromHold(-5)).toBeCloseTo(DEFAULT_POWER_CURVE.min);
  });
});

describe('spinFromPointer', () => {
  it('maps up on screen to follow and down to draw', () => {
    expect(spinFromPointer(0, -50, 100)).toEqual({ x: 0, y: 0.5 });
    expect(spinFromPointer(0, 50, 100)).toEqual({ x: 0, y: -0.5 });
  });

  it('maps right to right english', () => {
    expect(spinFromPointer(40, 0, 100)).toEqual({ x: 0.4, y: 0 });
  });

  it('clamps to the miscue limit', () => {
    const spin = spinFromPointer(300, -300, 100);
    expect(Math.hypot(spin.x, spin.y)).toBeCloseTo(MAX_SPIN_OFFSET, 1);
    expect(spin.x).toBeGreaterThan(0);
    expect(spin.y).toBeGreaterThan(0);
  });

  it('gives exactly no spin at the centre', () => {
    expect(spinFromPointer(0, 0, 100)).toEqual({ x: 0, y: 0 });
  });
});

describe('describeSpin', () => {
  it('names the main effects', () => {
    expect(describeSpin({ x: 0, y: 0 })).toEqual(['none']);
    expect(describeSpin({ x: 0, y: 0.5 })).toEqual(['follow']);
    expect(describeSpin({ x: -0.4, y: -0.5 })).toEqual(['draw', 'left']);
  });
});

describe('clampToTable', () => {
  it('keeps the cue ball inside the cushions', () => {
    expect(clampToTable({ x: 5, z: -5 }, 2, 1, 0.1)).toEqual({ x: 0.9, z: -0.4 });
  });
});
