import { Entities, Terrain, Water, Particles, Sectors, route } from '../../src/ignite/sdk';
import { PhysicsWorld, Vehicle, Character } from '../../src/ignite/sdk/physics';
import { Three as T, Animator } from '../../src/ignite/sdk/graphics';

export async function bench(
  measure: (name: string, work: () => void, count?: number, warmup?: number) => void,
) {
  for (const n of [1000, 5000, 10000]) {
    const entities = new Entities<{ speed: number }>();
    for (let i = 0; i < n; i++) entities.add({ components: { speed: i % 10 } });
    measure('entities + transforms ' + n, () => {
      entities.each('speed', (e) => {
        e.position.x += e.components.speed / 60;
      });
      entities.root.updateMatrixWorld();
    });
    entities.dispose();
  }
  for (const n of [100, 500, 1000]) {
    const w = await PhysicsWorld.create();
    try {
      w.add({ shape: { box: [100, 1, 100] }, position: [0, -0.5, 0] });
      for (let i = 0; i < n; i++)
        w.add({
          kind: 'dynamic',
          sleep: false,
          shape: { radius: 0.4 },
          position: [(i % 30) - 15, 0.4, Math.floor(i / 30) - 17],
        });
      measure('awake contacts ' + n, () => w.step(1 / 60), 80, 30);
      measure('100 rays over ' + n, () => {
        for (let i = 0; i < 100; i++)
          w.ray({ x: (i % 30) - 15, y: 4, z: Math.floor(i / 30) - 17 }, { x: 0, y: -1, z: 0 }, 10);
      });
    } finally {
      w.dispose();
    }
  }
  for (const n of [1, 10, 40]) {
    const w = await PhysicsWorld.create();
    try {
      w.add({ shape: { box: [400, 1, 400] }, position: [0, -0.5, 0] });
      const cars = Array.from({ length: n }, (_, i) => new Vehicle(w, [i * 4, 1, 0]));
      measure(
        n + ' vehicles',
        () => {
          for (const v of cars) v.update(1 / 60, 0.5, 0.1);
          w.step(1 / 60);
        },
        60,
        30,
      );
    } finally {
      w.dispose();
    }
  }
  for (const n of [1, 16, 64]) {
    const world = await PhysicsWorld.create();
    try {
      world.add({ shape: { box: [300, 1, 100] }, position: [0, -0.5, 0] });
      const actors = Array.from({ length: n }, (_, i) => new Character(world, [2 * i, 1, 0]));
      measure(
        n + ' characters',
        () => {
          for (const actor of actors) actor.move(1 / 60, 0, 1);
          world.step(1 / 60);
        },
        60,
        30,
      );
    } finally {
      world.dispose();
    }
  }
  for (const n of [1000, 10000, 50000]) {
    const p = new Particles(n);
    for (let i = 0; i < n; i++) p.emit(0, 0, 0, 1, 2, 3, 10);
    measure('particles ' + n, () => p.step(1 / 60));
  }
  for (const n of [32, 64, 128]) {
    const f = new Water(n, 0.5);
    f.pour(0, 0, 150);
    measure('water ' + n + '²', () => f.step(1 / 60));
  }
  const hill = Terrain.hills(12);
  for (const n of [16, 64, 128]) measure('terrain ' + n + '²', () => new Terrain(n, 1, hill));
  const sectors = new Sectors(32, 2, (x, z) => {
    const tile = new Terrain(16, 2, (u, v) => hill(x * 32 + u, z * 32 + v));
    return {
      dispose() {
        tile.heights.fill(0);
      },
    };
  });
  let x = 0;
  measure('stream one sector row', () => sectors.update((x += 32), 0));
  sectors.dispose();
  measure('A* detour', () => route([0, 0], [24, 0], (x, z) => x !== 12 || z > 3));
  for (const n of [500, 5000, 20000]) {
    const trees = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), n),
      m = new T.Matrix4();
    measure(n + ' vegetation matrices', () => {
      for (let i = 0; i < n; i++) trees.setMatrixAt(i, m.makeTranslation(i, 0, i));
    });
    trees.dispose();
    trees.geometry.dispose();
    trees.material.dispose();
  }
  const clip = new T.AnimationClip('walk', 1, [
    new T.NumberKeyframeTrack('.rotation[x]', [0, 0.5, 1], [0, 0.3, 0]),
  ]);
  const actors = Array.from({ length: 100 }, () => {
    const a = new Animator(new T.Group());
    a.play(clip);
    return a;
  });
  measure('100 clips', () => actors.forEach((a) => a.update(1 / 60)));
  actors.forEach((a) => a.dispose());
}
