import { PhysicsWorld, followBody, type XYZ, type Body, type BodySpec } from './physics.js';
import type { Stage } from './graphics.js';
import type { Object3D } from 'three';

/** Own the world through the stage so dependent controllers are released first. */
export class PhysicsScene {
  private bindings = new Set<ReturnType<typeof followBody>>();
  private constructor(
    readonly stage: Stage,
    readonly world: PhysicsWorld,
  ) {
    stage.simulate(world);
    stage.on('physics', () => {
      for (const b of this.bindings) b.capture();
    });
    stage.on('animation', (_, alpha) => {
      for (const b of this.bindings) b.draw(alpha);
    });
    stage.defer(() => this.bindings.clear());
  }
  static async create(stage: Stage, gravity?: XYZ) {
    const world = await PhysicsWorld.create(gravity);
    if (stage.destroyed) {
      world.dispose();
      throw Error('Stage disposed during initialization');
    }
    return new PhysicsScene(stage, world);
  }
  bind(body: Body, node: Object3D) {
    const b = followBody(body, node);
    this.bindings.add(b);
    b.draw(1);
    return () => this.bindings.delete(b);
  }
  block(position: XYZ, size: XYZ, color: number, opts: Omit<BodySpec, 'position' | 'shape'> = {}) {
    const body = this.world.add({ ...opts, position, shape: { box: size } });
    const mesh = this.stage.box(position, size, color);
    if (opts.rotation) mesh.quaternion.copy(opts.rotation);
    const unbind = opts.kind && opts.kind !== 'fixed' ? this.bind(body, mesh) : undefined;
    let live = true;
    return {
      body,
      mesh,
      remove: () => {
        if (!live || this.stage.destroyed) return;
        live = false;
        unbind?.();
        mesh.removeFromParent();
        this.world.raw.removeRigidBody(body);
      },
    };
  }
}
