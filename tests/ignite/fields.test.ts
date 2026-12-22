import { expect, test } from 'vitest';
import { Water, InteractionField, Particles, Terrain, Sectors, route } from '../../src/ignite/sdk';
test('closed basin conserves mass across a dry front and obstacles for 1000 steps', () => {
  const w = new Water(24, 0.5, 0);
  w.solid[20] = 1;
  w.pour(0, 0, 500);
  w.pour(0, 0, -10);
  for (let i = 0; i < 1000; i++) w.step(1 / 60);
  expect(w.volume).toBeCloseTo(0.49, 10);
  expect(Math.min(...w.depth)).toBeGreaterThanOrEqual(0);
  expect(w.depth[20]).toBe(0);
  expect(w.sample(0, 0).normal.length()).toBeCloseTo(1);
});
test('a stepped lake stays still', () => {
  const w = new Water(8, 1);
  w.depth[5] = 0.5;
  w.bed[5] = 0.5;
  w.step(0.1);
  expect(w.depth[5]).toBe(0.5);
});
test('chunk seams, pressure recovery and particle expiry', () => {
  const hill = Terrain.hills(4);
  expect(new Terrain(8, 1, hill).height(4, 0)).toEqual(
    new Terrain(8, 1, (x, z) => hill(x + 8, z)).height(-4, 0),
  );
  const field = new InteractionField(10);
  field.touch(3, 3, 1);
  let n = 0;
  field.step(3, () => n++);
  expect(n).toBe(1);
  expect(field.pressure[33]).toBe(0);
  const p = new Particles(2);
  for (let i = 0; i < 4; i++) p.emit(0, 0, 0, 0, 1, 0, 0.2);
  expect(p.count).toBe(2);
  p.step(1);
  expect(p.count).toBe(0);
});
test('teleport, backtracking and navigation detour', () => {
  let live = 0;
  const world = new Sectors(10, 1, () => {
    live++;
    return {
      dispose() {
        live--;
      },
    };
  });
  world.update(0, 0);
  world.update(10, 0);
  expect(live).toBe(12);
  world.update(-200, 0);
  expect(live).toBe(9);
  world.dispose();
  expect(live).toBe(0);
  expect(route([0, 0], [2, 0], (x, z) => x !== 1 || z !== 0)).toHaveLength(5);
});
test('particles retain Float32 integration order through a floor bounce and compaction', () => {
  const pool = new Particles(4);
  pool.emit(0, 0, 0, 1, 1, 1, 0.01);
  pool.emit(1, 1, 1, 2, -3, 4, 10);
  const position = new Float32Array([1, 1, 1]);
  const velocity = new Float32Array([2, -3, 4]);
  for (let i = 0; i < 100; i++) {
    const dt = 1 / 60;
    pool.step(dt, -9.81, 0.1, 0);
    velocity[1] = velocity[1]! - 9.81 * dt;
    for (let j = 0; j < 3; j++) {
      velocity[j] = velocity[j]! * Math.exp(-0.1 * dt);
      position[j] = position[j]! + dt * velocity[j]!;
    }
    if (position[1]! < 0) {
      position[1] = 0;
      velocity[1] = Math.abs(velocity[1]!) * 0.45;
    }
    expect(pool.count).toBe(1);
    expect(pool.position.slice(0, 3)).toEqual(position);
    expect(pool.velocity.slice(0, 3)).toEqual(velocity);
  }
});
