import { test, expect, vi } from 'vitest';
import { Runtime, Sectors, Particles, Terrain, Water } from '../../src/ignite/sdk';
import { PhysicsWorld, Vehicle, Character, surfaces } from '../../src/ignite/sdk/physics';

test('sector priority, bounded prefetch, cancellation, retry and eviction', () => {
  const keys = new Set<string>();
  let fail = true;
  const sectors = new Sectors(
    32,
    2,
    (x, z) => {
      const key = x + ',' + z;
      expect(keys.has(key)).toBe(false);
      keys.add(key);
      return {
        detail() {
          if (fail) {
            fail = false;
            throw Error('load');
          }
        },
        dispose() {
          keys.delete(key);
        },
      };
    },
    2,
  );
  expect(() => sectors.update(0, 0)).toThrow('load');
  expect(keys.size).toBe(0);
  sectors.update(0, 0);
  expect(sectors.count).toBe(11);
  expect(sectors.pending).toBe(14);
  for (let x = -1; x <= 1; x++)
    for (let z = -1; z <= 1; z++) expect(keys.has(x + ',' + z)).toBe(true);
  sectors.update(0, 0);
  expect(sectors.count).toBe(13);
  sectors.update(3200, 0);
  expect(sectors.count).toBe(11);
  expect(keys.has('0,0')).toBe(false);
  for (let n = 0; n < 7; n++) sectors.update(3200, 0);
  expect(sectors.count).toBe(25);
  expect(sectors.pending).toBe(0);
  sectors.dispose();
  expect(keys.size).toBe(0);
});

test('a visual deadline cannot postpone collision sectors or retain stale cells after teleport', () => {
  let time = 0;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => time);
  let live = 0;
  try {
    for (let cycle = 0; cycle < 100; cycle++) {
      const sectors = new Sectors(
        32,
        2,
        () => {
          live++;
          time++;
          return {
            dispose() {
              live--;
            },
          };
        },
        8,
        2,
      );
      sectors.update(0, 0);
      expect(live).toBe(9);
      sectors.update(0, 0);
      expect(live).toBe(11);
      sectors.update(3200, 0);
      expect(live).toBe(9);
      sectors.dispose();
      expect(live).toBe(0);
    }
  } finally {
    clock.mockRestore();
  }
});

test('one broken release does not keep other sectors alive', () => {
  let freed = 0;
  const s = new Sectors(1, 1, () => ({
    dispose() {
      if (!freed++) throw Error('failed');
    },
  }));
  s.update(0, 0);
  expect(() => s.dispose()).toThrow(AggregateError);
  expect(freed).toBe(9);
  expect(s.count).toBe(0);
});

test('resuming a repaired runtime never repeats a partially applied physics step', () => {
  const r = new Runtime(0.01);
  let steps = 0;
  r.on('physics', () => steps++);
  const cancel = r.on('physics', () => {
    throw Error('broken');
  });
  expect(() => r.advance(0.04)).toThrow('broken');
  cancel();
  r.paused = false;
  r.advance(0.01);
  expect(steps).toBe(2);
  expect(r.droppedSeconds).toBeCloseTo(0.04);
  r.dispose();
});

test('invalid input cannot poison live fields and particles', () => {
  const p = new Particles(1);
  expect(() => p.emit(0, 0, NaN, 0, 1, 0, 1)).toThrow();
  expect(() => p.step(-1)).toThrow();
  expect(p.count).toBe(0);
  expect(() => new Water(8, 1).sample(NaN, 2)).toThrow();
  expect(() => new Terrain(8, 1, Terrain.hills(8)).height(Infinity, 0)).toThrow();
});

test('controller teardown is safe before and after the world', async () => {
  for (let i = 0; i < 100; i++) {
    const w = await PhysicsWorld.create(),
      c = new Character(w, [0, 1, 0]),
      v = new Vehicle(w, [0, 1, 5]);
    expect(() => c.respawn([0, NaN, 0])).toThrow();
    if (i % 2) w.dispose();
    c.dispose();
    v.dispose();
    c.dispose();
    v.dispose();
    expect(() => c.move(1 / 60, 0, 0)).toThrow('Character disposed');
    expect(() => c.respawn([0, 1, 0])).toThrow('Character disposed');
    expect(() => v.update(1 / 60, 0, 0)).toThrow('Vehicle disposed');
    if (!w.disposed) expect(w.raw.bodies.len()).toBe(0);
    w.dispose();
  }
});

test.each([surfaces.concrete, surfaces.wood, surfaces.ice])(
  'compares braking and coasting on friction %f',
  async (friction) => {
    async function run(brake: number) {
      const w = await PhysicsWorld.create();
      try {
        w.add({ position: [0, -0.5, 0], shape: { box: [100, 1, 200] }, friction });
        const v = new Vehicle(w, [0, 1, 0]);
        for (let i = 0; i < 180; i++) {
          v.update(1 / 60, i < 60 ? 0 : 0.6, 0);
          w.step(1 / 60);
        }
        const start = v.body.translation().z;
        expect(Math.abs(v.wheels.currentVehicleSpeed())).toBeGreaterThan(0.1);
        expect([0, 1, 2, 3].every((i) => v.wheels.wheelIsInContact(i))).toBe(true);
        for (let i = 0; i < 90; i++) {
          v.update(1 / 60, 0, 0, brake);
          w.step(1 / 60);
        }
        return Math.abs(v.body.translation().z - start);
      } finally {
        w.dispose();
      }
    }
    expect(await run(1)).toBeLessThan(await run(0));
  },
);
