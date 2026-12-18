import { Terrain, route, random } from '@ignite/sdk';
import { Three as T, grid, material } from '@ignite/sdk/graphics';
import { player, person, trees } from './actors';
import { tr, type Lab } from './lab';
export function run(lab: Lab) {
  const s = lab.stage,
    fn = Terrain.hills(26, 1.3),
    terrain = new Terrain(96, 1, fn);
  const land = grid(96, 96, material('grass'));
  land.update((x, z) => terrain.height(x, z));
  s.scene.add(land.mesh);
  lab.world.add({
    position: [0, 0, 0],
    shape: { heights: terrain.heights, rows: 96, cols: 96, scale: [96, 1, 96] },
  });
  const rng = random(12);
  trees(
    lab,
    Array.from({ length: 230 }, () => {
      const x = (5 + 35 * rng()) * (rng() < 0.5 ? -1 : 1),
        z = rng() * 74 - 37;
      return [x, terrain.height(x, z), z];
    }),
  );
  const water = grid(1, 115, material('water'));
  water.mesh.position.y = -1.85;
  s.scene.add(water.mesh);
  const { c } = player(lab, [0, 3, 7]),
    npc = person(lab, 0xffcb43);
  const path = route([-3, -8], [3, -8], (x, z) => Math.abs(x) < 4 && (x !== 0 || z < -9));
  const marker = new T.Mesh(
    new T.OctahedronGeometry(0.35),
    material('resin', { color: 0xffcb43, emissive: 0xe37c00 }),
  );
  s.scene.add(marker);
  let done = false;
  s.on('fixed', (dt) => {
    const t = (lab.time * 1.5) % (2 * (path.length - 1)),
      u = Math.min(t, 2 * (path.length - 1) - t);
    const i = Math.min(Math.floor(u), path.length - 2),
      a = path[i]!,
      b = path[i + 1]!;
    const x = a[0] + (b[0] - a[0]) * (u - i),
      z = a[1] + (b[1] - a[1]) * (u - i);
    npc.root.position.set(x, terrain.height(x, z) + 0.84, z);
    npc.root.rotation.y = Math.atan2(a[0] - b[0], a[1] - b[1]) + (t > u ? Math.PI : 0);
    npc.animator.update(dt);
    marker.position.copy(npc.root.position);
    marker.position.y += 1.55;
    marker.rotation.y += dt;
    const near = npc.root.position.distanceTo(c.body.translation()) < 3;
    if (lab.keys.take('action') && near && !done) {
      lab.burst(marker.position);
      done = true;
      marker.visible = false;
    }
    lab.status(
      done
        ? tr('Guía encontrado', 'Guide found')
        : near
          ? tr('E para saludar', 'E to say hello')
          : tr('Busca al guía', 'Find the guide'),
    );
    if (c.body.translation().y < -4 || lab.keys.take('reset')) c.respawn([0, 3, 7]);
  });
  s.on('late', () => {
    s.day(0.28 + lab.time / 140);
    lab.chase(c.body);
  });
  lab.hint(
    'WASD para caminar. Sigue el diamante dorado.',
    'Walk with WASD. Follow the golden diamond.',
  );
}
