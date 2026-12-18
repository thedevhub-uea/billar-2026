import { test, expect, afterEach } from 'vitest';
import { PhysicsWorld, Character, Vehicle, Rapier as R } from '../../src/ignite/sdk/physics';
const dt = 1 / 60;
let w: PhysicsWorld;
afterEach(() => w.dispose());
const floor = () => w.add({ shape: { box: [100, 1, 100] }, position: [0, -0.5, 0] });
function steps(n: number) {
  for (let i = 0; i < n; i++) w.step(dt);
}
test('gravity, sensor events, sleeping stack, queries and checkpoint restoration', async () => {
  w = await PhysicsWorld.create();
  floor();
  const trigger = w.add({ shape: { box: [4, 0.1, 4] }, position: [0, 2, 0], sensor: true });
  const hits: boolean[] = [];
  w.contacts.on((e) => {
    if ([e.a, e.b].includes(trigger.collider(0).handle)) hits.push(e.started);
  });
  const box = w.add({ kind: 'dynamic', shape: { box: [1, 1, 1] }, position: [0, 4, 0] });
  steps(30);
  expect(box.translation().y).toBeCloseTo(4 - 9.81 * 0.125, 1);
  const copy = await PhysicsWorld.create(undefined, w.snapshot());
  steps(300);
  for (let i = 0; i < 300; i++) copy.step(dt);
  expect(copy.raw.getRigidBody(box.handle).translation()).toEqual(box.translation());
  copy.dispose();
  expect(hits).toEqual([true, false]);
  expect(box.isSleeping()).toBe(true);
  const top = w.add({ kind: 'dynamic', shape: { box: [1, 1, 1] }, position: [0, 2, 0] });
  steps(240);
  expect(top.translation().y).toBeCloseTo(1.5, 1);
  const down = { x: 0, y: -1, z: 0 },
    origin = { x: 0, y: 8, z: 0 };
  expect(w.ray(origin, down, 10)?.timeOfImpact).toBeCloseTo(6, 1);
  expect(w.sweep(new R.Ball(0.5), origin, { ...down, y: -10 })?.time_of_impact).toBeCloseTo(
    0.55,
    2,
  );
});
test('CCD stops a small fast ball at a thin wall', async () => {
  w = await PhysicsWorld.create([0, 0, 0]);
  w.add({ shape: { box: [0.03, 4, 4] }, position: [0, 0, 0] });
  const b = w.add({ shape: { radius: 0.04 }, position: [-1, 0, 0], kind: 'dynamic', ccd: true });
  b.setLinvel({ x: 180, y: 0, z: 0 }, true);
  steps(4);
  expect(b.translation().x).toBeLessThan(0);
});
test.each([0, 1])('collision conserves momentum, restitution %i', async (bounce) => {
  w = await PhysicsWorld.create([0, 0, 0]);
  const ball = (x: number, mass: number) =>
    w.add({ shape: { radius: 0.5 }, position: [x, 0, 0], mass, bounce, kind: 'dynamic' });
  const a = ball(-2, 1),
    b = ball(0, 2);
  a.setLinvel({ x: 4, y: 0, z: 0 }, true);
  steps(30);
  expect(a.linvel().x + 2 * b.linvel().x).toBeCloseTo(4, 2);
  expect(b.linvel().x - a.linvel().x).toBeCloseTo(4 * bounce, 1);
});
test('capsule walks and jumps with a landing', async () => {
  w = await PhysicsWorld.create();
  floor();
  const c = new Character(w, [0, 2, 0]);
  const walk = (n: number) => {
    for (let i = 0; i < n; i++) {
      c.move(dt, 1, 0);
      steps(1);
    }
  };
  walk(60);
  expect(c.grounded).toBe(true);
  c.move(dt, 1, 0, true);
  steps(1);
  walk(15);
  expect(c.body.translation().y).toBeGreaterThan(1.6);
  walk(70);
  expect(c.grounded).toBe(true);
  expect(c.body.translation().x).toBeGreaterThan(7);
  c.dispose();
});
test('suspension, grip and engine move chassis', async () => {
  w = await PhysicsWorld.create();
  floor();
  const car = new Vehicle(w, [0, 1, 0]);
  for (let i = 0; i < 120; i++) {
    car.update(dt, i < 30 ? 0 : 1, 0);
    steps(1);
  }
  expect(car.wheels.wheelIsInContact(0)).toBe(true);

  expect(car.body.translation().z).toBeLessThan(-3);
  car.dispose();
});
