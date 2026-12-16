import { Three as T } from '@ignite/sdk/graphics';
import type { XYZ } from '@ignite/sdk/physics';
import { player } from './actors';
import { tr, type Lab } from './lab';
export function run(lab: Lab) {
  const s = lab.stage;
  const checkpoints: XYZ[] = [
    [0, 1.3, 0],
    [1, 2, -15],
    [0, 2.4, -30],
  ];
  let checkpoint = 0;
  const { c } = player(lab, checkpoints[0]!);
  const rotor = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0);
  for (let i = 0; i <= 6; i++) {
    const x = [0, -0.7, 0.4, 1, 0.4, -0.4, 0][i]!,
      z = -5 * i,
      y = [0, 0.25, 0.5, 0.75, 0.9, 1, 1.2][i]!;
    const moving = i === 2 || i === 4;
    const { mesh, body } = lab.block(
      [x, y - 0.35, z],
      [i === 4 ? 4.6 : 3.8, 0.7, i === 4 ? 3.5 : 3.8],
      i % 3 === 0 ? 0x0fa99b : moving ? 0xf57e43 : 0x496cc0,
      { kind: moving ? 'kinematic' : 'fixed' },
    );
    s.box([0, 0.51, 0], [0.92, 0.025, 0.92], i % 3 === 0 ? 0x61ffca : 0xffe6a3, mesh);
    if (i === 2)
      s.on('fixed', () =>
        body.setNextKinematicTranslation({ x: x + Math.sin(lab.time * 1.6), y: y - 0.35, z }),
      );
    if (i === 4)
      s.on('fixed', () =>
        body.setNextKinematicRotation(rotor.setFromAxisAngle(axis, lab.time * 0.75)),
      );
    if (i === 1 || i === 5) lab.block([x + 1.35, y + 0.5, z], [0.55, 1, 2], 0xe73b4c);
    if (i % 3 === 0) {
      const trigger = lab.world.add({
        position: [x, y + 1, z],
        shape: { box: [3, 2, 2] },
        sensor: true,
      });
      const ring = new T.Mesh(
        new T.TorusGeometry(1.32, 0.08, 8, 48),
        new T.MeshStandardMaterial({ color: 0xffdb44, emissive: 0xd4820c }),
      );
      ring.position.set(x, y + 1.4, z - 0.8);
      s.scene.add(ring);
      lab.world.contacts.on(({ a, b, started }) => {
        if (
          started &&
          [a, b].includes(trigger.collider(0).handle) &&
          [a, b].includes(c.body.collider(0).handle) &&
          i / 3 > checkpoint
        ) {
          checkpoint = i / 3;
          lab.burst(ring.position);
          ring.visible = false;
        }
      });
    }
  }
  for (let i = 0; i < 50; i++)
    s.box([(i % 2 ? 1 : -1) * (8 + (i % 9)), -9 - (i % 5), 9 - i], [2, 11 + (i % 6), 2], 0x7094bb);
  lab.hint(
    'WASD para avanzar. Espacio para saltar. Cruza los tres aros.',
    'Move with WASD. Jump with Space. Cross all three hoops.',
  );
  s.on('fixed', () => {
    if (c.body.translation().y < -5 || lab.keys.take('reset')) c.respawn(checkpoints[checkpoint]!);
  });
  s.on('late', () => {
    lab.chase(c.body, 5, 2.5);
    lab.status(
      checkpoint === 2
        ? tr('¡Meta!', 'Finish!')
        : tr('Punto de control ', 'Checkpoint ') + (checkpoint + 1) + '/3',
    );
  });
}
