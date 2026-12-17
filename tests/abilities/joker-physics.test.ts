import { expect, it } from 'vitest';
import { World } from '../../src/ignite/sim/world';
import { R, Z } from '../../src/ignite/sim/table';
import { initialShot } from '../../src/ignite/sim/cue';

function roll(change: { bounce?: number; glide?: number } = {}) {
  const w = new World();
  const b = w.balls[2]!.reset(0.4, 0);
  Object.assign(b, change);
  b.v.z = 1.5;
  b.w.x = 1.5 / R;
  let rebound = 0;
  for (let i = 0; i < 1200; i++) {
    w.advance(1 / 120);
    rebound = Math.min(rebound, b.v.z);
  }
  return { rebound: -rebound, z: b.p.z };
}

it('bounce makes the rebound faster and glide makes the ball travel further', () => {
  const base = roll();
  expect(roll({ bounce: 1.15 }).rebound).toBeGreaterThan(base.rebound);
  const travel = (glide: number) => {
    const w = new World();
    const b = w.balls[2]!.reset(-1, 0);
    b.glide = glide;
    b.v.x = 0.5;
    b.w.z = -0.5 / R;
    w.advance(12);
    return b.p.x;
  };
  expect(travel(0.6)).toBeGreaterThan(travel(1) + 0.2);
});

it('never gives energy back from a cushion and clears modifiers on reset', () => {
  const w = new World();
  const b = w.balls[2]!.reset(0.4, Z - 0.1);
  b.bounce = 3;
  b.v.z = 1.5;
  w.advance(0.2);
  expect(b.v.z).toBeLessThan(0);
  expect(Math.abs(b.v.z)).toBeLessThan(1.5);
  w.reset();
  expect([b.bounce, b.glide, w.twin]).toEqual([1, 1, undefined]);
});

it('strikes the second cue ball with the same shot', () => {
  const w = new World();
  w.balls[0]!.reset(-0.6, 0);
  w.twin = w.balls[15]!.reset(-0.6, 0.15);
  w.shoot(initialShot);
  w.advance(0.3);
  expect(w.twin.v.x).toBeGreaterThan(1);
  expect(w.twin.v.x).toBeCloseTo(w.balls[0]!.v.x, 3);
});
