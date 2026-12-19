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
