import { test, expect } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  Director,
  EffectsBudget,
  countTo,
  screenAnchor,
  MusicClock,
  CosmeticPool,
} from '../../src/ignite/sdk';

test('clips handle priority, duplication, seeking, gaps and cancellation', () => {
  const d = new Director<number>();
  const clip = { id: 'a', start: 2, end: 6, priority: 1, data: 3 };
  expect(d.add(clip)).toBe(true);
  expect(d.add(clip)).toBe(false);
  d.add({ ...clip, id: 'b', priority: 2, start: 4 });
  expect(d.sample(5)).toMatchObject({ progress: 0.5, id: 'b' });
  expect(d.sample(3)?.id).toBe('a');
  expect(d.sample(6)).toBeUndefined();
  d.cancel();
  expect(d.sample(3)).toBeUndefined();
  expect(countTo(0, 123, 1.3)).toBe(123);
  expect(countTo(4, 8, 0.5)).toBe(6);
});
test('budget has cooldown, hysteresis, priority and a hard ceiling', () => {
  const b = new EffectsBudget();
  const frames = (n: number, v: number) => {
    for (let i = 0; i < n; i++) b.sample(v);
  };
  frames(90, 30);
  frames(90, 30);
  expect(b.allowance(60)).toBe(40);
  expect(b.allowance(60, 1)).toBe(60);
  frames(269, 10);
  expect(b.level).toBe(1);
  frames(600, 10);
  expect(b.level).toBe(0);
});
test('screen anchors reject points behind camera', () => {
  const cam = new PerspectiveCamera();
  expect(screenAnchor(new Vector3(0, 0, -1), cam, 500, 200)).toEqual({ x: 250, y: 100 });
  expect(screenAnchor(new Vector3(0, 0, 1), cam, 500, 200)).toBeNull();
});
test('pool removes stale ids on transfer and enforces per-group cap', () => {
  const p = new CosmeticPool(2);
  p.add(1, 2);
  p.add(1, 3);
  p.add(2, 2);
  expect(p.add(1, 4)).toBeUndefined();
  expect(p.add(1, 5)).toBe(3);
  p.clear();
  expect(p.add(1, 6)).toBeUndefined();
});
test('music changes on the bar and does not replay a suspended tab', () => {
  const clock = new MusicClock('A', 120, 4);
  const beats: string[] = [];
  for (const t of [0, 0.5, 1, 1.5, 2, 200]) {
    clock.update(t, (s) => beats.push(s));
    clock.state = 'B';
  }
  expect(beats).toEqual(['A', 'A', 'A', 'A', 'B', 'B']);
});
