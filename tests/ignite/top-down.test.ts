import { describe, expect, it, beforeAll } from 'vitest';
import { World } from '../../src/ignite/sim/world.ts';
import { initialShot } from '../../src/ignite/sim/cue.ts';
import { Director } from '../../src/ignite/sim/scenarios.ts';
import { Rig, TOP_DOWN, modes } from '../../src/ignite/view/camera.ts';
import {
  CHARGE,
  TABLE_OUTER,
  aimAt,
  chargePower,
  nextAim,
  startsTopDown,
  topDownFrame,
} from '../../src/ignite/view/top-down.ts';

/** Half the visible size of the table plane for a camera `distance` metres above it. */
function visibleHalf(fovDeg: number, aspect: number, distance: number) {
  const up = distance * Math.tan((fovDeg * Math.PI) / 360);
  return { up, across: up * aspect };
}

describe('topDownFrame', () => {
  it('fits the whole table inside the free area of a landscape screen', () => {
    const fov = 18;
    const { distance, portrait } = topDownFrame(fov, 16 / 9, 1920, 1080, { x: 72, y: 86 });
    expect(portrait).toBe(false);
    const half = visibleHalf(fov, 16 / 9, distance);
    expect(half.across * (1 - 144 / 1920)).toBeGreaterThanOrEqual(TABLE_OUTER.halfLength - 1e-9);
    expect(half.up * (1 - 172 / 1080)).toBeGreaterThanOrEqual(TABLE_OUTER.halfWidth - 1e-9);
  });

  it('turns the table on a tall screen so the long side runs up', () => {
    const fov = 30;
    const { distance, portrait } = topDownFrame(fov, 375 / 812, 375, 812, { x: 72, y: 86 });
    expect(portrait).toBe(true);
    const half = visibleHalf(fov, 375 / 812, distance);
    expect(half.up * (1 - 172 / 812)).toBeGreaterThanOrEqual(TABLE_OUTER.halfLength - 1e-9);
    expect(half.across * (1 - 144 / 375)).toBeGreaterThanOrEqual(TABLE_OUTER.halfWidth - 1e-9);
  });

  it('is as close as possible: one side of the table touches the free area', () => {
    const fov = 18;
    const { distance } = topDownFrame(fov, 4 / 3, 1024, 768, { x: 0, y: 0 });
    const half = visibleHalf(fov, 4 / 3, distance);
    const fitsAcross = Math.abs(half.across - TABLE_OUTER.halfLength) < 1e-9;
    const fitsUp = Math.abs(half.up - TABLE_OUTER.halfWidth) < 1e-9;
    expect(fitsAcross || fitsUp).toBe(true);
  });

  it('survives broken sizes', () => {
    const { distance } = topDownFrame(18, 0, 0, 0);
    expect(Number.isFinite(distance) && distance > 0).toBe(true);
  });
});

describe('bird’s-eye shot control', () => {
  it('a short click does not charge; holding charges smoothly up to full power', () => {
    expect(chargePower(0)).toBe(CHARGE.min);
    expect(chargePower(CHARGE.delay)).toBe(CHARGE.min);
    let prev = 0;
    for (let t = 0; t <= 3; t += 0.05) {
      const p = chargePower(t);
      expect(p).toBeGreaterThanOrEqual(prev);
      expect(p).toBeLessThanOrEqual(1);
      prev = p;
    }
    expect(chargePower(CHARGE.delay + CHARGE.fullSeconds)).toBeCloseTo(1);
  });

  it('is gentle at the start so soft shots are easy to dose', () => {
    const early = chargePower(CHARGE.delay + CHARGE.fullSeconds * 0.2);
    expect(early).toBeLessThan(0.2);
  });

  it('aims from the cue ball to the mouse with the Shot.angle convention', () => {
    expect(aimAt({ x: 0, z: 0 }, { x: 1, z: 0 })).toBeCloseTo(0);
    expect(aimAt({ x: 0, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(Math.PI / 2);
    expect(aimAt({ x: 0.3, z: 0.1 }, { x: 0.3, z: 0.1 })).toBeNull();
  });

  it('fine aim (Shift) turns only a fraction of the mouse movement', () => {
    expect(nextAim(0, 1, 0.5, false)).toBe(1);
    expect(nextAim(0, 1, null, true)).toBe(1);
    expect(nextAim(0.2, 0.6, 0.5, true)).toBeCloseTo(0.2 + 0.1 * 0.15);
    // Across ±PI it takes the short way round.
    expect(Math.abs(nextAim(3.1, -3.1, 3.1, true) - 3.1)).toBeLessThan(0.02);
  });
});

describe('Rig in bird’s-eye mode', () => {
  beforeAll(() => {
    Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
  });

  it('is offered as the sixth camera', () => {
    expect(modes[TOP_DOWN]).toBe('Cenital (2D)');
  });

  it('looks straight down at the table and keeps the mode after scene loads and resets', () => {
    const w = new World();
    const rig = new Rig();
    rig.camera.aspect = 16 / 9;
    const shot = { ...initialShot };
    const director = new Director(w, rig, shot);
    director.load(9);
    rig.setMode(TOP_DOWN, w, shot);
    rig.frame(w, shot, 1 / 60);
    const dir = rig.camera.getWorldDirection(rig.target.clone());
    expect(dir.y).toBeCloseTo(-1);
    expect(rig.camera.position.x).toBeCloseTo(0);
    expect(rig.camera.position.z).toBeCloseTo(0);

    director.load(9); // R and scene changes call home()
    expect(rig.mode).toBe(TOP_DOWN);
    rig.orbit(200, 100);
    rig.zoom(500);
    rig.frame(w, shot, 1 / 60);
    expect(rig.camera.getWorldDirection(rig.target.clone()).y).toBeCloseTo(-1);
  });

  it('gives the other cameras their normal up vector back', () => {
    const w = new World();
    const rig = new Rig();
    const shot = { ...initialShot };
    rig.setMode(TOP_DOWN, w, shot);
    rig.frame(w, shot, 1 / 60);
    rig.setMode(0, w, shot);
    expect(rig.mode).toBe(0);
    expect(rig.topDown).toBe(false);
    expect(rig.camera.up.toArray()).toEqual([0, 1, 0]);
    // A scene that switches the mode by hand also gets +y up back on the next frame.
    rig.setMode(TOP_DOWN, w, shot);
    rig.frame(w, shot, 1 / 60);
    rig.mode = 3;
    rig.frame(w, shot, 1 / 60);
    expect(rig.camera.up.toArray()).toEqual([0, 1, 0]);
  });

  it('hears the table from close by, not from the camera height', () => {
    const w = new World();
    const rig = new Rig();
    const shot = { ...initialShot };
    rig.setMode(TOP_DOWN, w, shot);
    rig.frame(w, shot, 1 / 60);
    expect(rig.camera.position.y).toBeGreaterThan(3);
    expect(rig.listener.position.y).toBeLessThan(1.5);
    rig.setMode(0, w, shot);
    expect(rig.listener).toBe(rig.camera);
  });
});

describe('starting view by device', () => {
  it('phones and tablets (finger, no hover) start in the bird’s-eye view', () => {
    expect(startsTopDown({ coarse: true, hover: false })).toBe(true);
  });

  it('computers start in 3D, also laptops with a touch screen', () => {
    expect(startsTopDown({ coarse: false, hover: true })).toBe(false);
    expect(startsTopDown({ coarse: false, hover: false })).toBe(false);
  });

  it('a Rig outside a browser starts in 3D', () => {
    const rig = new Rig();
    expect(rig.topDown).toBe(false);
  });
});
