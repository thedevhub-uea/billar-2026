import { IrradianceField } from '../../src/ignite/sdk/rendering';
import { Three as T } from '../../src/ignite/sdk/graphics';
import { it, expect } from 'vitest';
import { compileGraph, type Pass } from '../../src/ignite/sdk/render-graph';
const pass = (name: string, reads: string[] = [], persistent = false): Pass => ({
  name,
  reads,
  budget: 1,
  draw() {},
  target: name === 'screen' ? undefined : { format: 'rgba8', scale: 1, persistent },
});
it('orders producers, prunes dead passes and aliases only expired outputs', () => {
  const { plan, slots } = compileGraph(
    [pass('screen', ['c']), pass('unused'), pass('b', ['a']), pass('a'), pass('c', ['b'])],
    'screen',
  );
  expect(plan.map((p) => p.pass.name)).toEqual(['a', 'b', 'c', 'screen']);
  expect(slots).toHaveLength(2);
  expect(plan.map((p) => p.slot)).toEqual([0, 1, 0, -1]);
  expect(
    compileGraph(
      [pass('screen', ['c']), pass('b', ['a']), pass('a', [], true), pass('c', ['b'])],
      'screen',
    ).slots,
  ).toHaveLength(3);
});
it('rejects cycles, missing sources, duplicate producers and invalid surfaces', () => {
  const screen = pass('screen', ['a']);
  for (const passes of [
    [screen],
    [screen, pass('a', ['screen'])],
    [screen, pass('a'), pass('a')],
    [screen, { ...pass('a'), target: { format: 'rgba8' as const, scale: Infinity } }],
  ])
    expect(() => compileGraph(passes, 'screen')).toThrow();
});
it('interpolates SH symmetrically and updates only on displacement or invalidation', () => {
  const field = new IrradianceField(
    [-1, 1].map((x) => {
      const sh = new T.SphericalHarmonics3();
      sh.coefficients[0]!.set(x < 0 ? 1 : 0, 0, x > 0 ? 1 : 0);
      return { position: new T.Vector3(x, 0, 0), range: 4, sh };
    }),
  );
  const camera = new T.Vector3();
  expect(field.sample(camera)).toBe(true);
  expect(field.light.sh.coefficients[0]!.toArray()).toEqual([0.5, 0, 0.5]);
  expect(field.sample(camera)).toBe(false);
  expect(field.sample(camera, true)).toBe(true);
  field.sample(camera.setScalar(30));
  expect(field.light.sh.coefficients[0]!.length()).toBe(0);
});
