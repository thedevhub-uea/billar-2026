import type { PhysicsState } from '@shared';
import { CosmeticPool } from '../../ignite/sdk/presentation';
import type { World, Impact } from '../../ignite/sim/world';
import type { Ball } from '../../ignite/sim/ball';
import { pockets } from '../../ignite/sim/table';
import { gameWorld } from './game-physics';

/** Only this presentation world retains bodies across loadTable. Never used by a solver port. */
export class Baskets {
  readonly world = gameWorld();
  private pool = new CosmeticPool(5);
  private retired = new Set<number>();
  private sleeping = true;
  private idle = 0;
  constructor(
    public level: number,
    onImpact?: (impact: Impact) => void,
  ) {
    this.world.reset();
    this.world.hz = level >= 3 ? 480 : 240;
    this.world.iterations = level >= 3 ? 4 : 3;
    this.world.onImpact = onImpact;
  }
  clear() {
    this.pool.clear();
    this.retired.clear();
    this.world.reset();
    this.sleeping = true;
    this.idle = 0;
  }
  private insert(id: number, bag: number, source?: Ball) {
    const old = this.pool.add(bag, id);
    if (old !== undefined) {
      this.world.balls[old]!.active = false;
      this.retired.add(old);
    }
    const ball = this.world.balls[id]!;
    const center = pockets[bag]!;
    const count = this.world.balls.filter((o) => o.active && o.bag === bag).length;
    const theta = count * 2.4;
    ball.reset(
      center.x + Math.sin(theta) * 0.031,
      center.z + Math.cos(theta) * 0.031,
      -0.176 + count * 0.032,
    );
    ball.bag = bag;
    const net = this.world.nets[bag]!;
    if (source) {
      ball.p.copy(source.p);
      ball.v.copy(source.v);
      ball.w.copy(source.w);
      ball.q.copy(source.q);
    }
    if (this.level > 1) {
      net.wake();
      this.sleeping = false;
      this.idle = 0;
    }
  }
  reconcile(table: PhysicsState) {
    if (!this.level) return;
    const retained = table.balls.filter((b) => b.id && b.potted);
    if (!retained.length) {
      this.clear();
      return;
    }
    for (const body of this.world.balls) {
      if (body.active && !retained.some((b) => b.id === body.id)) {
        body.active = false;
        this.pool.remove(body.id);
      }
    }
    for (const b of retained) {
      if (this.retired.has(b.id) || this.world.balls[b.id]?.active) continue;
      const bag = pockets.findIndex((p) => Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < 0.12);
      if (bag >= 0) this.insert(b.id, bag);
    }
  }
  step(replay: World, seconds: number) {
    if (!this.level) return;
    if (this.level > 1) {
      for (const b of replay.balls) {
        if (!b.active || b.bag < 0 || this.retired.has(b.id) || this.world.balls[b.id]!.active)
          continue;
        this.insert(b.id, b.bag, b);
      }
    }
    if (this.sleeping) return;
    this.world.advance(Math.min(0.05, seconds));
    if (!this.world.steps) return;
    this.idle += seconds;
    this.sleeping = this.world.nets.every((n) => n.asleep || !n.load) || this.idle > 4;
  }
  visible(b: Ball) {
    const other = this.world.balls[b.id]!;
    return other.active && (!b.active || b.bag >= 0) ? other : b;
  }
}
