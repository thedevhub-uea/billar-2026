import { test, expect } from 'vitest';
import { Runtime, Entities, Resources, random } from '../../src/ignite/sdk';
test('bounded fixed ticks, frame order, pause and disposal', () => {
  const r = new Runtime(0.1, 2),
    log: string[] = [];
  for (const phase of [
    'input',
    'fixed',
    'physics',
    'gameplay',
    'animation',
    'late',
    'render',
    'maintenance',
  ] as const)
    r.on(phase, () => log.push(phase));
  r.use((runtime) => {
    runtime.after(0.2, () => log.push('timer'));
    return () => log.push('closed');
  });
  r.advance(10);
  expect(log.join(' ')).toBe(
    'input fixed physics fixed timer physics gameplay animation late render maintenance',
  );
  expect(r.droppedSeconds).toBeCloseTo(9.8);
  r.paused = true;
  r.advance(0.3);
  r.paused = false;
  r.scale = 0.5;
  r.advance(0.1);
  expect(r.tick).toBe(2);
  r.advance(0.1);
  expect(r.tick).toBe(3);
  r.dispose();
  r.dispose();
  r.advance(1);
  expect(log.at(-1)).toBe('closed');
});
test('isolated hierarchies, cloned prefabs, stable seeds', () => {
  const world = new Entities<{ speed: number }>(),
    e = world.add({ components: { speed: 3 }, position: [1, 0, 0], tags: ['run'] });
  const child = world.add(e.snapshot(), e);
  child.components.speed = 4;
  world.root.updateMatrixWorld();
  expect(child.matrixWorld.elements[12]).toBe(2);
  let count = 0;
  world.each('speed', () => count++, 'run');
  e.visible = false;
  world.each('speed', () => count++);
  expect(count).toBe(2);
  world.remove(e);
  expect(world.get(child.id)).toBeUndefined();
  expect(random(2)()).toBe(random(2)());
});
test('leases release once even for late loads and rejected loads can retry', async () => {
  const freed: string[] = [];
  let n = 0;
  const cache = new Resources(
    async (k) => {
      if (++n === 1) throw Error('missing');
      return k;
    },
    (k) => freed.push(k),
  );
  await expect(cache.acquire('x').value).rejects.toThrow();
  const a = cache.acquire('x'),
    b = cache.acquire('x');
  expect(a.value).toBe(b.value);
  a.release();
  a.release();
  expect(freed).toEqual([]);
  cache.dispose();
  await b.value;
  expect(freed).toEqual(['x']);
  b.release();
});
