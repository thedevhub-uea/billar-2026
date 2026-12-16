import { Water } from '@ignite/sdk';
import { Three as T, grid, material } from '@ignite/sdk/graphics';
import { buoyancy } from '@ignite/sdk/physics';
import { trees } from './actors';
import { el, tr, type Lab } from './lab';

export function run(lab: Lab) {
  const s = lab.stage,
    field = new Water(65, 0.65, 1.7);
  const waves = grid(64, 41.6, material('water', { clearcoat: 0.6 }));
  s.scene.add(waves.mesh);
  lab.block([0, -0.3, 0], [43, 0.6, 43], 0xd0a76a);
  for (const d of [-1, 1]) {
    lab.block([21 * d, 0.5, 0], [2, 4, 43], 0xb39b74);
    lab.block([0, 0.5, 21 * d], [43, 4, 2], 0x91ac63);
  }
  trees(
    lab,
    Array.from({ length: 64 }, (_, i) => [i % 2 ? 21 : -21, 2.1, Math.sin(i * 42) * 20]),
  );
  const boat = lab.block([0, 2, 6], [1.65, 0.62, 3.4], 0xf16632, {
    kind: 'dynamic',
    mass: 620,
    damping: 0.38,
  }).body;
  boat.setAngularDamping(1.2);
  for (let i = 0; i < 8; i++) {
    const crate = lab.block([Math.sin(i * 41) * 10, 2, -i * 2], [1, 1, 1], 0xffb54a, {
      kind: 'dynamic',
      mass: 300,
      damping: 0.4,
    }).body;
    s.on('fixed', (dt) => buoyancy(crate, field, dt, 0.4, 0.4));
  }
  const input = el<HTMLInputElement>('level');
  input.hidden = false;
  input.value = '40';
  s.on('fixed', (dt) => {
    field.wind = Number(input.value) * 0.0018;
    const p = boat.translation();
    if (lab.keys.take('jump')) field.pour(p.x + 1, p.z, 340);
    field.step(dt);
    buoyancy(boat, field, dt, 0.64, 1.35);
    const force = new T.Vector3(0, 0, lab.z * dt * 2400).applyQuaternion(boat.rotation());
    boat.applyImpulse(force, true);
    boat.applyTorqueImpulse({ x: 0, y: -lab.x * dt * 950, z: 0 }, true);
    lab.status(
      tr('Oleaje ', 'Wave height ') +
        Math.round(field.wind * 100) +
        ' cm · ' +
        Math.round(field.volume) +
        ' m³',
    );
  });
  s.on('late', () => {
    waves.update((x, z) => field.height(x, z));
    lab.chase(boat, 8, 4, true);
  });
  lab.hint(
    'WASD para navegar. Espacio añade agua. Ajusta el oleaje.',
    'WASD to steer. Space adds water. Adjust the waves.',
  );
}
