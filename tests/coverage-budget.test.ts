import * as T from 'three';
import { it, expect } from 'vitest';
import { Coverage } from '../src/ignite/view/coverage';
import type { Globals } from '../src/ignite/view/uniforms';
import { gameWorld } from '../src/adapters/ignite/game-physics';
import { textileConfig as s } from '../src/ignite/fiber-settings';
it('bounds complete frames, invalidates on contact and retains full experiments', () => {
  const g = {
    layoutTex: { value: new T.DataTexture(new Float32Array(201 * 101 * 4), 201, 101) },
    foot: Array.from({ length: 16 }, () => new T.Vector4()),
    population: { value: new T.Vector4() },
    detailRange: { value: new T.Vector4() },
    drawRangeM: { value: new T.Vector2() },
    liveZones: {},
    renderPolicy: {},
    rootScale: {},
  };
  const plan = new Coverage({ ...g, foot: { value: g.foot } } as unknown as Globals);
  const camera = new T.PerspectiveCamera(60, 1, 0.001, 100);
  const focus = new T.Vector3();
  const world = gameWorld();
  const update = () => plan.update(world, camera, focus, 1080, 1000);
  camera.position.set(0, 0.1, 0.1);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  update();
  expect(plan.stats.submitted).toBe(1000);
  expect(plan.sizes.reduce((a, n, i) => a + n * 2 ** i, 0)).toBe(1000);
  update();
  expect(plan.reused).toBe(true);
  world.balls[0]!.reset(0.44, 0.23);
  update();
  expect(plan.reused).toBe(false);
  focus.x = 0.001;
  update();
  expect(plan.reused).toBe(false);
  const ball = world.balls[0]!;
  ball.reset(0, 0);
  ball.onCloth = true;
  update();
  const center = 50 * 200 + 100;
  const protectedCount = plan.counts[center]!;
  expect(protectedCount).toBeGreaterThan(0);
  ball.active = false;
  update();
  expect(plan.counts[center]!).toBeLessThan(protectedCount);
  expect(plan.stats.submitted).toBe(1000);
  camera.position.y = 8;
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  update();
  expect(plan.stats.submitted).toBe(0);
  // The dead band filters projection jitter and the scale converges over time.
  camera.position.set(0, 0.6, 0);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  const level = () => (g.rootScale as { value: number }).value;
  update();
  expect(level()).toBeGreaterThan(0);
  expect(level()).toBeLessThan(1);
  for (let n = 0; n < 20; n++) update();
  const steady = level();
  camera.position.y += 0.0005;
  camera.updateMatrixWorld();
  update();
  expect(level()).toBe(steady);
  const old = s.mode;
  try {
    s.mode = 'Full Table Geometry';
    update();
    expect(plan.stats.submitted).toBeGreaterThan(1000);
  } finally {
    s.mode = old;
  }
});
