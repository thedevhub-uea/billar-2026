import { test, expect } from 'vitest';
import { Object3D, Quaternion, Vector3 } from 'three';
import { PhysicsWorld, Character, Vehicle, followBody } from '../../src/ignite/sdk/physics';
import { Water, Terrain, Runtime } from '../../src/ignite/sdk';

const dt = 1 / 60;

test('a restored local world follows the same collision and removal sequence', async () => {
  const w = await PhysicsWorld.create();
  try {
    w.add({ position: [0, -0.5, 0], shape: { box: [10, 1, 10] }, bounce: 0.6 });
    const body = w.add({
      position: [0, 3, 0],
      kind: 'dynamic',
      shape: { radius: 0.25 },
      bounce: 0.6,
      ccd: true,
    });
    for (let i = 0; i < 10; i++) w.step(dt);
    const copy = await PhysicsWorld.create(undefined, w.snapshot().slice());
    try {
      const events: boolean[][] = [[], []];
      [w, copy].forEach((world, i) => world.contacts.on(({ started }) => events[i]!.push(started)));
      const other = copy.raw.getRigidBody(body.handle);
      for (let i = 0; i < 120; i++) {
        w.step(dt);
        copy.step(dt);
        expect(other.translation().y).toBeCloseTo(body.translation().y, 5);
        expect(other.linvel().y).toBeCloseTo(body.linvel().y, 5);
      }
      expect(events[0]!.slice(0, 2)).toEqual([true, false]);
      expect(events[0]).toEqual(events[1]);
      copy.raw.removeRigidBody(other);
      copy.step(dt);
      expect(copy.raw.bodies.len()).toBe(1);
      expect(w.raw.bodies.len()).toBe(2);
    } finally {
      copy.dispose();
    }
  } finally {
    w.dispose();
  }
});

test('the visual transform interpolates fixed substeps without moving the body', async () => {
  const w = await PhysicsWorld.create([0, 0, 0]);
  const clock = new Runtime(dt, 2).simulate(w);
  try {
    const b = w.add({ kind: 'dynamic', position: [0, 0, 0], shape: { radius: 0.5 } });
    b.setLinvel({ x: 6, y: 0, z: 0 }, true);
    b.setAngvel({ x: 0, y: 1, z: 0 }, true);
    const object = new Object3D();
    const link = followBody(b, object);
    clock.on('physics', () => link.capture());
    clock.on('animation', (_, alpha) => link.draw(alpha));
    clock.advance(dt * 1.5);
    expect(object.position.x).toBeCloseTo(0.05, 5);
    expect(object.rotation.y).toBeCloseTo(dt / 2, 4);
    expect(b.translation().x).toBeCloseTo(0.1, 5);
    clock.advance(dt * 5);
    expect(clock.tick).toBe(3);
    expect(clock.droppedSeconds).toBeCloseTo(dt * 3, 8);
    expect(object.position.x).toBeCloseTo(0.25, 5);
  } finally {
    clock.dispose();
  }
});

test('a rider follows a quarter turn and respawn clears the anchor', async () => {
  const w = await PhysicsWorld.create();
  try {
    const floor = w.add({ kind: 'kinematic', position: [0, -0.5, 0], shape: { box: [6, 1, 6] } });
    const c = new Character(w, [1, 1.3, 0]);
    const q = new Quaternion(),
      up = new Vector3(0, 1, 0);
    for (let i = 0; i <= 180; i++) {
      floor.setNextKinematicRotation(q.setFromAxisAngle(up, (Math.max(0, i - 60) * Math.PI) / 240));
      c.move(dt, 0, 0);
      w.step(dt);
    }
    expect(c.grounded).toBe(true);
    expect(Math.abs(c.body.translation().x)).toBeLessThan(0.05);
    expect(c.body.translation().z).toBeCloseTo(-1, 1);
    c.respawn([0, 2, 0]);
    c.move(dt, 0, 0);
    w.step(dt);
    expect(c.body.translation().z).toBeCloseTo(0, 5);
    expect(c.grounded).toBe(false);
  } finally {
    w.dispose();
  }
});

test('jump grace survives a short fall but expires, buffered jumps fire on landing', async () => {
  const w = await PhysicsWorld.create();
  try {
    const floor = w.add({ position: [0, -0.5, 0], shape: { box: [6, 1, 6] } });
    const c = new Character(w, [0, 1.3, 0]);
    const move = (jump = false) => {
      c.move(dt, 0, 0, jump);
      w.step(dt);
    };
    for (const frames of [2, 10]) {
      c.respawn([0, 1.3, 0]);
      for (let i = 0; i < 60; i++) move();
      expect(c.grounded).toBe(true);
      floor.setEnabled(false);
      w.step(dt);
      for (let i = 0; i < frames; i++) move();
      expect(c.grounded).toBe(false);
      move(true);
      expect(c.velocity.y > 0).toBe(frames === 2);
      floor.setEnabled(true);
      w.step(dt);
    }
    c.respawn([0, 0.87, 0]);
    move(true);
    for (let i = 0; i < 6; i++) move();
    expect(c.velocity.y).toBeGreaterThan(0);
  } finally {
    w.dispose();
  }
});

test('autostep climbs a 15 cm curb and stops at a 1 m wall', async () => {
  const w = await PhysicsWorld.create();
  try {
    w.add({ position: [0, -0.5, 0], shape: { box: [16, 1, 6] } });
    w.add({ position: [3, 0.075, 0], shape: { box: [4, 0.15, 6] } });
    w.add({ position: [4, 0.65, 0], shape: { box: [0.5, 1, 6] } });
    const c = new Character(w, [0, 1.3, 0]);
    for (let i = 0; i < 120; i++) {
      c.move(dt, i > 45 ? 1 : 0, 0);
      w.step(dt);
    }
    expect(c.body.translation().x).toBeGreaterThan(3);
    expect(c.body.translation().x).toBeLessThan(3.75);
    expect(c.body.translation().y).toBeCloseTo(0.985, 1);
    expect(c.grounded).toBe(true);
  } finally {
    w.dispose();
  }
});

test.each([-1, 1])('climbs and descends a 5 degree ramp with wheel contact (%i)', async (sign) => {
  const w = await PhysicsWorld.create();
  try {
    const angle = (sign * Math.PI) / 36;
    const rotation = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angle);
    w.add({ position: [0, -0.5, 0], shape: { box: [20, 1, 200] }, rotation, friction: 1 });
    const car = new Vehicle(w, [0, 1, 0]);
    for (let i = 0; i < 180; i++) {
      car.update(dt, i < 60 ? 0 : 0.75, 0, i < 60 ? 1 : 0);
      w.step(dt);
    }
    const p = car.body.translation();
    expect(p.z).toBeLessThan(-5);
    expect(Math.abs(p.x)).toBeLessThan(0.5);
    const ride = p.y + p.z * Math.tan(angle);
    expect(ride).toBeGreaterThan(0.4);
    expect(ride).toBeLessThan(1);
    expect([0, 1, 2, 3].every((i) => car.wheels.wheelIsInContact(i))).toBe(true);
  } finally {
    w.dispose();
  }
});

test('seeded seam heights match and planar height queries agree with raycasts', async () => {
  const a = new Terrain(16, 1, Terrain.hills(47)),
    h = Terrain.hills(47);
  const b = new Terrain(16, 1, (x, z) => h(x + 16, z));
  for (let z = -8; z <= 8; z += 0.25) expect(a.height(8, z)).toBe(b.height(-8, z));
  const terrain = new Terrain(16, 1, (x, z) => x * 0.1 + z * 0.2);
  const w = await PhysicsWorld.create();
  try {
    w.add({
      position: [0, 0, 0],
      shape: { heights: terrain.heights, rows: 16, cols: 16, scale: [16, 1, 16] },
    });
    w.step(dt);
    for (const x of [-7, 0, 2.4])
      for (const z of [-3, 0, 6.1]) {
        const hit = w.ray({ x, y: 5, z }, { x: 0, y: -1, z: 0 }, 10)!;
        expect(5 - hit.timeOfImpact).toBeCloseTo(terrain.height(x, z), 4);
      }
  } finally {
    w.dispose();
  }
});

test('sloping wet/dry front conserves an inflow pulse at variable intervals', () => {
  const water = new Water(24, 0.25, 0);
  for (let i = 0; i < water.bed.length; i++) water.bed[i] = 0.005 * (i % 24);
  water.pour(2, 0, 120);
  for (let i = 0; i < 800; i++) water.step(i % 2 ? 1 / 30 : 1 / 120);
  expect(water.depth.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
  expect(water.volume).toBeCloseTo(0.12, 9);
  expect(water.sample(-2, 0).depth).toBeGreaterThan(0);
  expect(water.sample(-2, 0).velocity.toArray().every(Number.isFinite)).toBe(true);
});

test('a moving support cannot carry the capsule through a wall', async () => {
  const w = await PhysicsWorld.create();
  try {
    const floor = w.add({ kind: 'kinematic', position: [0, -0.5, 0], shape: { box: [10, 1, 6] } });
    w.add({ position: [1.5, 1.1, 0], shape: { box: [0.2, 2, 6] } });
    const c = new Character(w, [0, 1.3, 0]);
    for (let i = 0; i < 180; i++) {
      floor.setNextKinematicTranslation({ x: Math.max(0, i - 60) * dt, y: -0.5, z: 0 });
      c.move(dt, 0, 0);
      w.step(dt);
    }
    expect(c.body.translation().x).toBeGreaterThan(0.9);
    expect(c.body.translation().x).toBeLessThan(1.09);
  } finally {
    w.dispose();
  }
});
