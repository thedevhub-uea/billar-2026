import { Three as T, material } from '@ignite/sdk/graphics';
import { Rapier as R } from '@ignite/sdk/physics';
import { tr, type Lab } from './lab';
export function run(lab: Lab) {
  const s = lab.stage,
    w = lab.world;
  lab.block([0, -0.25, 0], [24, 0.5, 20], 0x526685);
  lab.block([-5, 1, 0], [6, 0.24, 2.5], 0x49b6a8, {
    rotation: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.32),
  });
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++)
      lab.block(
        [i * 0.91 - 2, 0.47 + 0.91 * j, -3],
        [0.9, 0.9, 0.9],
        (j + i) % 2 ? 0xfbb652 : 0xfd734e,
        { kind: 'dynamic', mass: 1, friction: 0.85 },
      );
  const pin = lab.block([5, 6, 0], [0.3, 0.3, 0.3], 0xffffff).body;
  const bob = lab.block([7, 4, 0], [1.1, 1.1, 1.1], 0x2acecc, { kind: 'dynamic' }).body;
  const zero = new T.Vector3();
  w.raw.createImpulseJoint(R.JointData.rope(3, zero, zero), pin, bob, true);
  const cord = s.box([0, 0, 0], [0.05, 0.05, 1], 0x253447);
  s.on('late', () => {
    const p = new T.Vector3().copy(pin.translation()),
      b = new T.Vector3().copy(bob.translation());
    cord.position.copy(p).lerp(b, 0.5);
    cord.scale.z = p.distanceTo(b);
    cord.lookAt(b);
  });
  const detector = w.add({ position: [0, 1, 3], shape: { box: [6, 3, 0.1] }, sensor: true });
  let hits = 0;
  w.contacts.on((e) => {
    if (e.started && [e.a, e.b].includes(detector.collider(0).handle)) hits++;
  });
  const balls = Array.from({ length: 12 }, (_, i) => {
    const mesh = new T.Mesh(
      new T.SphereGeometry(0.33, 24, 16),
      material(i % 2 ? 'metal' : 'resin'),
    );
    mesh.castShadow = true;
    s.scene.add(mesh);
    const body = w.add({
      kind: 'dynamic',
      shape: { radius: 0.33 },
      position: [-6, 3 + i * 0.75, 0],
      bounce: i % 2 ? 0.15 : 0.75,
      ccd: true,
      mass: 2,
    });
    lab.bind(body, mesh);
    return body;
  });
  let next = 0;
  s.camera.position.set(9, 8, 15);
  s.camera.lookAt(0, 2, 0);
  lab.hint(
    'Espacio lanza una esfera. A y D cambian el ángulo.',
    'Space launches a sphere. Use A and D to change the angle.',
  );
  s.on('fixed', () => {
    if (lab.keys.take('jump')) {
      const ball = balls[next++ % balls.length]!;
      ball.setTranslation({ x: 0, y: 1, z: 7 }, true);
      ball.setLinvel({ x: lab.x * 5, y: 2, z: -65 }, true);
    }
    lab.status(tr('Cruces del sensor ', 'Sensor crossings ') + hits);
  });
}
