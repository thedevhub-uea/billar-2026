import { describe, expect, it } from 'vitest';
import {
  GUIDE_PRESETS,
  GUIDE_PRESETS_ASSISTED,
  castBall,
  cueBallAfterContact,
  objectBallDirection,
  planGuide,
  rayCircle,
  reflect,
  type AimScene,
} from '../../src/render/aim-geometry';

const R = 0.028575;

function scene(balls: AimScene['balls'] = [], cue = { x: -0.5, z: 0 }): AimScene {
  return {
    cue,
    balls,
    width: 2.24,
    height: 1.12,
    radius: R,
    pockets: [
      { center: { x: -1.12, z: -0.56 }, radius: 0.06 },
      { center: { x: 1.12, z: 0.56 }, radius: 0.06 },
    ],
  };
}

describe('rayCircle', () => {
  it('finds the first crossing in front of the ray', () => {
    expect(rayCircle({ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 0 }, 0.25)).toBeCloseTo(0.75);
  });

  it('misses circles behind or to the side', () => {
    expect(rayCircle({ x: 0, z: 0 }, { x: 1, z: 0 }, { x: -1, z: 0 }, 0.25)).toBeNull();
    expect(rayCircle({ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, 0.25)).toBeNull();
  });
});

describe('castBall', () => {
  it('stops the cue ball touching the object ball (centres 2R apart)', () => {
    const hit = castBall({ x: -0.5, z: 0 }, { x: 1, z: 0 }, scene([{ id: 3, x: 0, z: 0 }]));
    expect(hit.kind).toBe('ball');
    if (hit.kind !== 'ball') return;
    expect(hit.ball).toBe(3);
    expect(hit.point.x).toBeCloseTo(-2 * R, 6);
  });

  it('hits the nearest ball first', () => {
    const hit = castBall(
      { x: -0.5, z: 0 },
      { x: 1, z: 0 },
      scene([
        { id: 5, x: 0.5, z: 0 },
        { id: 2, x: 0.1, z: 0.01 },
      ]),
    );
    expect(hit.kind === 'ball' && hit.ball).toBe(2);
  });

  it('meets the cushion one radius before the table edge', () => {
    const hit = castBall({ x: 0, z: 0 }, { x: 0, z: 1 }, scene());
    expect(hit.kind).toBe('cushion');
    expect(hit.point.z).toBeCloseTo(0.56 - R, 6);
    if (hit.kind === 'cushion') expect(hit.normal).toEqual({ x: 0, z: -1 });
  });

  it('reports a pocket when the ball heads into it', () => {
    const dir = { x: Math.cos(Math.atan2(0.56, 1.12)), z: Math.sin(Math.atan2(0.56, 1.12)) };
    const hit = castBall({ x: 0, z: 0 }, dir, scene());
    expect(hit.kind).toBe('pocket');
  });
});

describe('contact directions', () => {
  it('reflects off a cushion', () => {
    expect(reflect({ x: 0.6, z: 0.8 }, { x: 0, z: -1 })).toEqual({ x: 0.6, z: -0.8 });
  });

  it('sends the object ball along the line of centres', () => {
    const d = objectBallDirection({ x: 0, z: 0 }, { x: 0.03, z: 0.04 });
    expect(d.x).toBeCloseTo(0.6);
    expect(d.z).toBeCloseTo(0.8);
  });

  it('stops the cue ball on a full hit without spin and follows/draws with spin', () => {
    const dir = { x: 1, z: 0 };
    const full = { x: 1, z: 0 };
    expect(Math.hypot(...Object.values(cueBallAfterContact(dir, full, 0)))).toBeCloseTo(0);
    expect(cueBallAfterContact(dir, full, 0.8).x).toBeGreaterThan(0);
    expect(cueBallAfterContact(dir, full, -0.8).x).toBeLessThan(0);
  });

  it('leaves at 90 degrees from the object ball on a cut without spin', () => {
    const dir = { x: 1, z: 0 };
    const objectDir = { x: Math.SQRT1_2, z: Math.SQRT1_2 };
    const after = cueBallAfterContact(dir, objectDir, 0);
    expect(after.x * objectDir.x + after.z * objectDir.z).toBeCloseTo(0);
  });
});

describe('planGuide by difficulty', () => {
  const balls = [{ id: 1, x: 0, z: 0.01 }];

  it('easy: line to contact, ghost ball, object and cue lines', () => {
    const plan = planGuide(scene(balls), 0, { x: 0, y: 0 }, GUIDE_PRESETS.easy);
    expect(plan.ghost).not.toBeNull();
    expect(plan.segments.map((s) => s.kind)).toEqual(['cue', 'object', 'cueAfter']);
  });

  it('easy: draws one cushion bounce before the first ball', () => {
    const plan = planGuide(
      scene([], { x: 0, z: 0 }),
      Math.PI / 2 - 0.3,
      { x: 0, y: 0 },
      GUIDE_PRESETS.easy,
    );
    expect(plan.segments.filter((s) => s.kind === 'cue')).toHaveLength(2);
  });

  it('normal: only the cue ball line up to the first contact, no bounce', () => {
    const plan = planGuide(scene(balls), 0, { x: 0, y: 0 }, GUIDE_PRESETS.normal);
    expect(plan.segments.map((s) => s.kind)).toEqual(['cue']);
    expect(plan.ghost).toBeNull();
    const bounce = planGuide(scene([], { x: 0, z: 0 }), 1.2, { x: 0, y: 0 }, GUIDE_PRESETS.normal);
    expect(bounce.segments).toHaveLength(1);
  });

  it('hard: draws nothing (RF-16)', () => {
    const plan = planGuide(scene(balls), 0, { x: 0, y: 0 }, GUIDE_PRESETS.hard);
    expect(plan.segments).toHaveLength(0);
    expect(plan.ghost).toBeNull();
  });

  it('assisted variant: short line in hard, short object line in normal', () => {
    const hard = planGuide(scene(balls), 0, { x: 0, y: 0 }, GUIDE_PRESETS_ASSISTED.hard);
    expect(hard.segments).toHaveLength(1);
    const [segment] = hard.segments;
    expect(
      segment && Math.hypot(segment.to.x - segment.from.x, segment.to.z - segment.from.z),
    ).toBeCloseTo(0.25);
    const normal = planGuide(scene(balls), 0, { x: 0, y: 0 }, GUIDE_PRESETS_ASSISTED.normal);
    expect(normal.segments.map((s) => s.kind)).toEqual(['cue', 'object']);
  });
});
