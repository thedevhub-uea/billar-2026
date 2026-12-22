import { test, expect } from 'vitest';
import { Replica, decodeSnapshot } from '../../src/ignite/sdk';
import { Resolution, material, Animator, Three as T } from '../../src/ignite/sdk/graphics';
test('a clamped recovery at full resolution does not block a real GPU overload', () => {
  const r = new Resolution();
  r.sample(5, 2);
  for (let i = 0; i < 12; i++) r.sample(32, 3);
  expect(r.scale).toBe(0.95);
});
test('resolution ignores CPU stalls and recovers after GPU pressure', () => {
  const r = new Resolution();
  for (let i = 0; i < 50; i++) {
    r.sample(undefined, 70);
    r.sample(22, 40);
  }
  expect(r.scale).toBe(1);
  r.sample(25, 4);
  expect(r.scale).toBe(0.95);
  for (let i = 0; i < 100; i++) r.sample(3, 3);
  expect(r.scale).toBe(1);
});
test('replication rejects out of order and unbounded data', () => {
  const replica = new Replica(3);
  for (const tick of [0, 2, 1])
    expect(replica.receive(JSON.stringify({ tick, id: 3, position: [tick, 0, 0] }))).toBe(
      tick !== 1,
    );
  expect(replica.sample(1)).toEqual([1, 0, 0]);
  expect(() => decodeSnapshot('{"id":2,"tick":1,"position":[1,1,1e99]}')).toThrow();
  expect(() => decodeSnapshot(' '.repeat(1025))).toThrow();
});
test('procedural clip and composed finish', () => {
  const m = material('resin', { roughness: 0.5 });
  expect(m.clearcoat).toBe(1);
  expect(m.roughness).toBe(0.5);
  m.dispose();
  const node = new T.Object3D(),
    a = new Animator(node);
  a.play(
    new T.AnimationClip('lift', 1, [new T.NumberKeyframeTrack('.position[y]', [0, 1], [0, 2])]),
  );
  a.update(0.5);
  expect(node.position.y).toBeCloseTo(1);
  a.dispose();
});
