import { it, expect } from 'vitest';
import { checkpoint, finish, onCourse, bridge } from '../../src/labs/course';
it('connects each disc with a traversable strip and rejects lateral shortcuts', () => {
  for (let n = 0; n < finish; n++) {
    const a = checkpoint(n),
      b = checkpoint(n + 1),
      mid = bridge(n);
    for (let i = 0; i < 32; i++)
      expect(onCourse(a.x + ((b.x - a.x) * i) / 32, a.z + ((b.z - a.z) * i) / 32, n)).toBe(true);
    expect(onCourse(mid.x + Math.cos(mid.angle) * 1.1, mid.z - Math.sin(mid.angle) * 1.1, n)).toBe(
      false,
    );
  }
  expect(onCourse(0, -90, finish)).toBe(false);
});
