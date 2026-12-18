import { Animator, Three as T } from '@ignite/sdk/graphics';
import { Character, Vehicle, type XYZ } from '@ignite/sdk/physics';
import type { Lab } from './lab';

export function person(lab: Lab, color = 0xe9502b) {
  const s = lab.stage,
    root = new T.Group();
  s.scene.add(root);
  s.box([0, 0.13, 0], [0.57, 0.61, 0.36], color, root);
  s.box([0, 0.55, 0], [0.46, 0.42, 0.45], 0xffce96, root);
  s.box([0, 0.73, 0.02], [0.49, 0.18, 0.5], 0x293049, root);
  s.box([0, 0.67, -0.23], [0.5, 0.07, 0.22], color, root);
  s.box([0, 0.14, 0.21], [0.38, 0.42, 0.17], 0x182942, root);
  const tracks = [];
  for (const side of [-1, 1]) {
    const leg = s.box([side * 0.15, -0.48, 0], [0.22, 0.58, 0.24], 0x21395e, root);
    s.box([0, -0.46, -0.08], [1.05, 0.25, 1.3], 0xfdf6dc, leg);
    const arm = s.box([side * 0.36, 0.08, 0], [0.15, 0.59, 0.22], color, root);
    for (const [part, sign] of [
      [leg, 1],
      [arm, -1],
    ] as const)
      tracks.push(
        new T.NumberKeyframeTrack(
          part.uuid + '.rotation[x]',
          [0, 0.3, 0.6],
          [0.6, -0.6, 0.6].map((v) => v * sign * side),
        ),
      );
  }
  const animator = s.own(new Animator(root));
  animator.play(new T.AnimationClip('walk', 0.6, tracks));
  return { root, animator };
}
export function player(lab: Lab, start: XYZ) {
  const s = lab.stage,
    c = s.own(new Character(lab.world, start)),
    { root, animator } = person(lab);
  lab.bind(c.body, root);
  s.on('fixed', (dt) => {
    if (!root.visible) return;
    c.move(dt, lab.x, lab.z, lab.keys.take('jump'), lab.keys.held('sprint'));
    if (lab.x || lab.z) {
      root.rotation.y = Math.atan2(-lab.x, -lab.z);
      animator.update(dt);
    }
  });
  return { c, root };
}
export function car(lab: Lab, start: XYZ) {
  const s = lab.stage,
    v = s.own(new Vehicle(lab.world, start)),
    root = new T.Group();
  s.scene.add(root);
  lab.bind(v.body, root);
  s.box([0, 0, 0], [1.76, 0.55, 3.54], 0xff872e, root);
  s.box([0, 0.43, 0.15], [1.46, 0.5, 1.92], 0x244263, root);
  s.box([0, 0.72, 0.15], [1.52, 0.11, 1.97], 0xffab32, root);
  for (const side of [-1, 1]) {
    s.box([side * 0.55, 0.08, 1.78], [0.44, 0.15, 0.06], 0xd22416, root);
    s.box([side * 0.55, 0.08, -1.78], [0.44, 0.15, 0.06], 0xfff3bb, root);
  }
  const wheel = new T.CylinderGeometry(0.34, 0.34, 0.26, 16).rotateZ(Math.PI / 2);
  const rubber = new T.MeshStandardMaterial({ color: 0x172239 });
  for (let i = 0; i < 4; i++) {
    const mesh = new T.Mesh(wheel, rubber);
    mesh.castShadow = true;
    root.add(mesh);
    mesh.position.copy(v.wheels.wheelChassisConnectionPointCs(i)!);
    s.on('late', () => {
      mesh.position.y = -(v.wheels.wheelSuspensionLength(i) ?? 0.47);
      mesh.rotation.set(v.wheels.wheelRotation(i) ?? 0, v.wheels.wheelSteering(i) ?? 0, 0, 'YXZ');
    });
  }
  return v;
}
export function drive(lab: Lab, v: Vehicle, dt: number) {
  v.update(dt, -lab.z, -lab.x, lab.keys.held('jump') ? 1 : 0, lab.keys.held('sprint'));
}
export function trees(lab: Lab, positions: XYZ[]) {
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.14, 0.23, 2, 7),
    new T.MeshStandardMaterial({ color: 0x804632 }),
    positions.length,
  );
  const crown = new T.InstancedMesh(
    new T.IcosahedronGeometry(1.3, 0),
    new T.MeshStandardMaterial({ color: 0x35a577, flatShading: true }),
    positions.length,
  );
  const m = new T.Matrix4();
  positions.forEach(([x, y, z], i) => {
    trunk.setMatrixAt(i, m.makeTranslation(x, y + 1, z));
    crown.setMatrixAt(i, m.makeScale(1, 1 + (i % 3) * 0.3, 1).setPosition(x, y + 2.6, z));
  });
  crown.castShadow = trunk.castShadow = true;
  lab.stage.scene.add(trunk, crown);
  return [trunk, crown];
}
