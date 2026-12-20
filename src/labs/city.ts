import { random, Sectors } from '@ignite/sdk';
import { Three as T, type BoxSpec } from '@ignite/sdk/graphics';
import type { XYZ, Body } from '@ignite/sdk/physics';
import { car, player, person, drive, trees } from './actors';
import { tr, params, type Lab } from './lab';

const Profiler = params.has('trace') ? (await import('./city-profile')).Profiler : undefined;

export function run(lab: Lab) {
  const s = lab.stage,
    w = lab.world;
  const { root, c } = player(lab, [0, 1.4, 6]);
  const v = car(lab, [1.8, 1, 1]);
  const radius = Math.min(4, Math.max(1, Math.trunc(Number(params.get('radius')) || 2)));
  const profile = Profiler ? new Profiler(1024, { generation: 2, activate: 1 }) : undefined;
  if (profile) {
    profile.attach(s);
    s.scene.userData.profile = profile;
  }
  const city = s.own(
    new Sectors(
      32,
      radius,
      (ix, iz) => {
        const start = profile && performance.now();
        const x = ix * 32,
          z = iz * 32;
        const seed = Math.imul(ix, 314159) ^ Math.imul(iz, 23941) ^ 1201,
          rng = random(seed);
        const group = new T.Group(),
          details = new T.Group(),
          walls: { position: XYZ; size: XYZ }[] = [];
        const shell: BoxSpec[] = [],
          trim: BoxSpec[] = [];
        function box(position: XYZ, size: XYZ, color: number, list: BoxSpec[]) {
          list.push({ position, size, color });
        }
        group.add(details);
        s.scene.add(group);
        const bodies: Body[] = [];
        function wall(position: XYZ, size: XYZ, color: number) {
          walls.push({ position, size });
          box(position, size, color, shell);
        }
        wall([x, -0.15, z], [32, 0.3, 32], 0x384459);
        for (const dir of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            box([x, 0.014, z + dir * (6 + i * 4)], [0.12, 0.025, 1.8], 0xffe6aa, trim);
            box([x + dir * (6 + i * 4), 0.014, z], [1.8, 0.025, 0.12], 0xffe6aa, trim);
          }
          for (let i = -3; i <= 3; i++)
            box([x + i, 0.022, z + dir * 4.4], [0.53, 0.022, 1.15], 0xe8f0eb, trim);
        }
        const plants: XYZ[] = [];
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const px = x + a * 10.25,
              pz = z + b * 10.25;
            wall([px, 0.075, pz], [11.5, 0.15, 11.5], 0xbfc6bf);
            const park = rng() < 0.17;
            if (park) {
              box([px, 0.16, pz], [9, 0.04, 9], 0x64b776, shell);
              for (let i = 0; i < 4; i++)
                plants.push([px + rng() * 7 - 3.5, 0.15, pz + rng() * 7 - 3.5]);
            } else {
              const h = 5 + 3 * Math.floor(rng() * 6),
                color = [0xd37558, 0xffcf82, 0x88afba, 0xe9d9b8, 0x5d809a][Math.floor(rng() * 5)]!;
              const bx = px + 0.8 * a,
                bz = pz + 0.8 * b;
              // Open ground floor with an entrance facing the avenue.
              if (a === 1 && b === -1) {
                wall([bx + 3.8, 1.6, bz], [0.4, 3.2, 8], color);
                for (const side of [-1, 1]) wall([bx, 1.6, bz + side * 3.8], [8, 3.2, 0.4], color);
                wall([bx, (h + 3.2) / 2, bz], [8, h - 3.2, 8], color);
              } else wall([bx, h / 2, bz], [8, h, 8], color);
              box([bx, h + 0.23, bz], [8.35, 0.46, 8.35], 0xf3ebd8, trim);
              box([bx, h + 0.8, bz], [3.1, 0.9, 2.4], 0x617082, trim);
              for (let y = 4; y < h; y += 3) {
                box([bx - a * 4.02, y, bz], [0.09, 1.36, 7.28], 0x254967, trim);
                box([bx, y, bz - b * 4.02], [7.28, 1.36, 0.09], 0x254967, trim);
              }
              plants.push([px - a * 4.5, 0.15, pz]);
            }
            box([px - a * 5, 2.15, pz - b * 4.9], [0.1, 4, 0.1], 0x223751, trim);
            box([px - a * 5, 4.2, pz - b * 4.9], [0.42, 0.58, 0.42], 0xffdf88, trim);
          }
        const releaseShell = s.boxes(group, shell),
          releaseDetails = s.boxes(details, trim);
        const forest = trees(lab, plants);
        details.add(...forest);
        if (profile) profile.record('generation', performance.now() - start!);
        return {
          detail(near: boolean) {
            const before = profile && performance.now();
            details.visible = near;
            if (near)
              for (const { position, size } of walls)
                bodies.push(w.add({ position, shape: { box: size } }));
            else for (const body of bodies.splice(0)) w.raw.removeRigidBody(body);
            if (profile)
              profile.record(near ? 'activate' : 'deactivate', performance.now() - before!);
          },
          dispose() {
            const before = profile && performance.now();
            for (const body of bodies) w.raw.removeRigidBody(body);
            releaseShell();
            releaseDetails();
            group.removeFromParent();
            for (const mesh of forest) {
              mesh.dispose();
              mesh.geometry.dispose();
              mesh.material.dispose();
            }
            if (profile) profile.record('release', performance.now() - before!);
          },
        };
      },
      2,
      0.8,
    ),
  );
  city.update(0, 0);
  const walker = person(lab, 0x33b6bf);
  const taxi = s.box([-2, 0.58, -15], [1.65, 0.83, 3.4], 0x28b2bf);
  s.box([0, 0.68, 0], [0.85, 0.56, 0.58], 0x214165, taxi);
  const traffic = w.add({
    position: [-2, 0.58, -15],
    kind: 'kinematic',
    shape: { box: [1.65, 0.83, 3.4] },
  });
  lab.bind(traffic, taxi);
  let driving = false,
    arrived = false;
  const goal = new T.Mesh(
    new T.TorusGeometry(2.4, 0.15, 10, 40),
    new T.MeshStandardMaterial({ color: 0xffc42e, emissive: 0xcf6512 }),
  );
  goal.position.set(1.7, 2, -31);
  s.scene.add(goal);
  const position = new T.Vector3();
  lab.hint(
    'WASD para moverte. E para entrar o salir del coche. Busca el aro.',
    'WASD to move. E to enter or exit the car. Reach the hoop.',
  );
  s.on('fixed', (dt) => {
    position.copy(driving ? v.body.translation() : c.body.translation());
    if (lab.keys.take('action')) {
      if (driving) {
        const exit = new T.Vector3(2.2, 0, 0)
          .applyQuaternion(v.body.rotation())
          .add(v.body.translation());
        exit.y = 1.1;
        c.body.setEnabled(true);
        c.respawn(exit.toArray());
        driving = false;
        root.visible = true;
      } else if (position.distanceTo(v.body.translation()) < 6) {
        driving = true;
        c.body.setEnabled(false);
        root.visible = false;
      }
    }
    if (driving) drive(lab, v, dt);
    else v.update(dt, 0, 0, 1);
    if (lab.keys.take('reset') || position.y < -4) {
      v.body.setEnabled(true);
      v.body.setTranslation({ x: 1.8, y: 1, z: 1 }, true);
      v.body.setRotation(new T.Quaternion(), true);
      v.body.setLinvel(new T.Vector3(), true);
      v.body.setAngvel(new T.Vector3(), true);
      c.respawn([0, 1.4, 6]);
      position.set(0, 1, 6);
    }
    const velocity = v.body.linvel();
    const start = profile?.enabled && performance.now();
    city.update(position.x, position.z, velocity.x, velocity.z);
    if (typeof start === 'number') {
      profile!.record('stream.update', performance.now() - start);
      profile!.record('stream.pending', city.pending);
    }
    const active = driving || position.distanceTo(v.body.translation()) < 36;
    if (v.body.isEnabled() !== active) v.body.setEnabled(active);
    const block = Math.round(position.z / 32) * 32,
      street = Math.round(position.x / 32) * 32;
    const angle = lab.time * 0.24;
    walker.root.position.set(street - 5.3, 1, block + 10 * Math.sin(angle));
    walker.root.rotation.y = Math.cos(angle) > 0 ? Math.PI : 0;
    walker.animator.update(dt);
    const target = { x: street - 2, y: 0.58, z: block + Math.sin(angle) * 25 };
    const current = traffic.translation();
    if (Math.abs(current.z - target.z) > 10 || Math.abs(current.x - target.x) > 10)
      traffic.setTranslation(target, true);
    traffic.setNextKinematicTranslation(target);
    if (position.distanceTo(goal.position) < 3.3 && !arrived) {
      arrived = true;
      goal.visible = false;
      lab.burst(goal.position);
    }
    if (s.tick % 160 === 0) lab.music?.tone(94, 2, 0.014, 0.3, lab.music.music);
  });
  s.on('late', () => {
    s.day(0.34 + lab.time / 180, position);
    lab.chase(driving ? v.body : c.body, driving ? 8 : 5.7, driving ? 3 : 2.1, driving);
    lab.status(
      (arrived
        ? tr('Destino alcanzado', 'Destination reached')
        : Math.round(position.distanceTo(goal.position)) + ' m') +
        ' · ' +
        city.count +
        tr(' sectores', ' sectors'),
    );
  });
}
