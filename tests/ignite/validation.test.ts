import { test, expect } from 'vitest';
import { Runtime, Water, Sectors } from '../../src/ignite/sdk';
import { PhysicsWorld, Vehicle, Character, Rapier as R } from '../../src/ignite/sdk/physics';
import { createHash } from 'node:crypto';
import { gamePhysics } from '../../src/adapters/ignite/game-physics';
const dt = 1 / 60;

test('preserves the base shot events, spin outcome and serialized save', () => {
  const result = gamePhysics.simulate(gamePhysics.createRack('club', 'duel'), {
    angle: 0,
    power: 0.8,
    spin: { x: 0, y: 0 },
  });
  expect(createHash('sha256').update(JSON.stringify(result)).digest('hex')).toBe(
    '96fd1dfc55a52b722d1017c56c2d955bbba4ae9e25bbcffdbf52f9939c6b2d17',
  );
});
test('controller rides a lateral kinematic platform', async () => {
  const w = await PhysicsWorld.create();
  try {
    const floor = w.add({ kind: 'kinematic', position: [0, -0.5, 0], shape: { box: [6, 1, 6] } });
    const c = new Character(w, [0, 1.3, 0]);
    for (let i = 0; i < 180; i++) {
      floor.setNextKinematicTranslation({ x: Math.max(0, i - 60) * dt, y: -0.5, z: 0 });
      c.move(dt, 0, 0);
      w.step(dt);
    }
    expect(c.grounded).toBe(true);
    expect(c.body.translation().x).toBeGreaterThan(1.8);
  } finally {
    w.dispose();
  }
});
test('a vehicle turns left and brakes on a high grip surface', async () => {
  const w = await PhysicsWorld.create();
  try {
    w.add({ position: [0, -0.5, 0], shape: { box: [200, 1, 200] }, friction: 1 });
    const v = new Vehicle(w, [0, 1, 0]);
    for (let i = 0; i < 150; i++) {
      v.update(dt, i < 30 ? 0 : 0.6, i < 70 ? 0 : 0.32);
      w.step(dt);
    }
    const speed = Math.abs(v.wheels.currentVehicleSpeed());
    expect(v.body.translation().x).toBeLessThan(-0.2);
    expect(speed).toBeGreaterThan(3);
    for (let i = 0; i < 60; i++) {
      v.update(dt, 0, 0, 1);
      w.step(dt);
    }
    expect(Math.abs(v.wheels.currentVehicleSpeed())).toBeLessThan(speed * 0.35);
  } finally {
    w.dispose();
  }
});
test('constraint limits extension of a compound body', async () => {
  const w = await PhysicsWorld.create();
  try {
    const anchor = w.add({ position: [0, 5, 0], shape: { radius: 0.2 } });
    const bob = w.add({ position: [1, 4, 0], kind: 'dynamic', shape: { radius: 0.5 } });
    w.raw.createCollider(R.ColliderDesc.cylinder(0.15, 0.16).setTranslation(0, -0.4, 0), bob);
    const o = { x: 0, y: 0, z: 0 };
    w.raw.createImpulseJoint(R.JointData.rope(2, o, o), anchor, bob, true);
    for (let i = 0; i < 300; i++) w.step(dt);
    expect(bob.numColliders()).toBe(2);
    expect(bob.translation().y).toBeGreaterThan(2.95);
  } finally {
    w.dispose();
  }
});
test.each([620, 1000])('four probes settle a %i kg box and dissipate drift', async (mass) => {
  const w = await PhysicsWorld.create();
  try {
    const f = new Water(16, 1, 1.7);
    const box = w.add({
      position: [0, 2, 0],
      kind: 'dynamic',
      shape: { box: [1.65, 0.62, 3.4] },
      mass,
    });
    box.setLinvel({ x: 1, y: 0, z: 0 }, true);
    for (let i = 0; i < 900; i++) {
      w.buoyancy(box, f, 0.64, 1.35, 0.31);
      w.step(dt);
    }
    // Archimedes' principle gives draft = mass / (density * waterplane area).
    const draft = mass / (1000 * 4 * 0.64 * 1.35);
    expect(box.translation().y).toBeCloseTo(1.7 + 0.31 - draft, 2);
    expect(Math.abs(box.linvel().x)).toBeLessThan(0.01);
  } finally {
    w.dispose();
  }
});
test('bad geometry is rejected before creating bodies', async () => {
  const w = await PhysicsWorld.create();
  try {
    for (const shape of [
      { box: [1, 0, 1] as [number, number, number] },
      { radius: NaN },
      { mesh: new Float32Array(9), indices: new Uint32Array([1, 2, 3]) },
    ]) {
      expect(() => w.add({ position: [0, 0, 0], shape })).toThrow();
    }
    expect(w.raw.bodies.len()).toBe(0);
  } finally {
    w.dispose();
  }
  expect(() => w.step(dt)).toThrow();
  w.dispose();
});
test('streaming has bounded residency across 2000 transitions', () => {
  let live = 0;
  const stream = new Sectors(20, 2, () => {
    live++;
    return {
      dispose() {
        live--;
      },
    };
  });
  for (let i = 0; i < 2000; i++) {
    stream.update(i * 20, (i % 7) * 20);
    if (live > 49) throw Error('Unbounded residency');
  }
  stream.dispose();
  expect(live).toBe(0);
});
test('cleanup continues on errors and a failed system pauses only one instance', () => {
  const r = new Runtime(),
    other = new Runtime();
  let n = 0;
  r.defer(() => n++);
  r.defer(() => {
    throw Error('failed release');
  });
  r.on('gameplay', () => {
    throw Error('system failed');
  });
  expect(() => r.advance(dt)).toThrow();
  expect(r.paused).toBe(true);
  other.advance(dt);
  expect(other.tick).toBe(1);
  expect(() => r.dispose()).toThrow(AggregateError);
  expect(n).toBe(1);
  other.dispose();
});
test('fixed triggers report kinematic capsules entering and leaving', async () => {
  const w = await PhysicsWorld.create();
  try {
    w.add({ position: [0, 0, 0], shape: { box: [1, 3, 1] }, sensor: true });
    const c = new Character(w, [0, 0, 0]);
    const events: boolean[] = [];
    w.contacts.on((e) => events.push(e.started));
    w.step(dt);
    c.respawn([3, 0, 0]);
    w.step(dt);
    expect(events).toEqual([true, false]);
  } finally {
    w.dispose();
  }
});
