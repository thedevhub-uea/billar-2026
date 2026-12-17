import { describe, expect, it } from 'vitest';
import type { Vec2 } from '@shared';
import { createRack } from '../../src/adapters/ignite/rack';

function distance(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

describe('createRack', () => {
  it('creates a deterministic rack with valid ball spacing', () => {
    const first = createRack('same-seed', 'run');
    const second = createRack('same-seed', 'run');
    expect(first).toEqual(second);
    expect(first.balls).toHaveLength(16);
    expect(first.balls.find((item) => item.id === 8)).toBeDefined();
    for (let i = 0; i < first.balls.length; i++) {
      for (let j = i + 1; j < first.balls.length; j++) {
        expect(distance(first.balls[i]!.pos, first.balls[j]!.pos)).toBeGreaterThanOrEqual(
          first.table.ballRadius * 2,
        );
      }
    }
  });
});
