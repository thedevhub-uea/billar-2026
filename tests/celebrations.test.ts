import { it, expect } from 'vitest';
import { Vector3 } from 'three';
import { Celebrations } from '../src/reality/view/celebrations';
it('caps and replays local bursts without allocating per particle', () => {
  const fx = new Celebrations();
  fx.emit('coins', 100000, 5, 0, new Vector3());
  fx.emit('coins', 1, 5, 0, new Vector3());
  expect(fx.counts().coins).toBe(1024);
  fx.update(3);
  expect(fx.counts().coins).toBe(0);
  fx.reset();
  fx.emit('coins', 5, 5, 0, new Vector3());
  expect(fx.children.length).toBe(1);
  fx.dispose();
  expect(fx.children.length).toBe(0);
});
