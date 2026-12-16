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
  const { body: boat, mesh: hull } = lab.block([0, 2, 6], [1.65, 0.62, 3.4], 0xf16632, {
    kind: 'dynamic',
    mass: 620,
    damping: 0.38,
  });
  s.box([0, 0.54, 0], [0.94, 0.09, 0.96], 0xfff3d9, hull);
  s.box([0, 0.94, -0.09], [0.72, 0.75, 0.34], 0x234562, hull);
  s.box([0, 1.37, -0.09], [0.81, 0.12, 0.46], 0xfff3d9, hull);
  s.box([0, 0.58, 0.52], [0.35, 0.67, 0.15], 0x172842, hull);
  for (const d of [-1, 1]) s.box([0.49 * d, 0.32, 0], [0.1, 0.45, 1.02], 0xfff4da, hull);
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
    if (lab.z && s.tick % 3 === 0) {
      const wake = new T.Vector3(0, 0, 1.7)
        .applyQuaternion(boat.rotation())
        .add(boat.translation());
      field.pour(wake.x, wake.z, -12);
      field.pour(wake.x + 0.66, wake.z, 6);
      field.pour(wake.x - 0.66, wake.z, 6);
      lab.spark.emit(wake.x, 1.8, wake.z, Math.sin(s.tick), 1.2, 0, 0.32);
    }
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
