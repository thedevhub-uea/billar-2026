import { Three as T } from '@ignite/sdk/graphics';
import { car, drive, trees } from './actors';
import type { Lab } from './lab';
export function run(lab: Lab) {
  const s = lab.stage;
  lab.block([0, -0.51, 0], [105, 1, 160], 0x79aa68, { friction: 0.25 });
  for (const x of [-18, 18]) {
    lab.block([x, 0, 0], [12, 0.12, 84], 0x374458, { friction: 1 });
    for (let z = -40; z <= 40; z += 5) s.box([x, 0.07, z], [0.14, 0.02, 2], 0xffeed2);
    for (const z of [-42, 42]) {
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI) / 36,
          rot = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -a * Math.sign(z * x));
        lab.block(
          [x * Math.cos(a), 0, z + Math.sign(z) * 18 * Math.sin(a)],
          [12, 0.12, 2.35],
          0x374458,
          { rotation: rot },
        );
      }
    }
  }
  lab.block([-20, 0.59, -18], [4, 0.3, 7], 0xff9556, {
    rotation: new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.19),
  });
  for (let i = 0; i < 8; i++)
    lab.block([-14, 0.8, -i * 3], [1.25, 1.3, 1.25], 0xc16243, { kind: 'dynamic', mass: 40 });
  trees(
    lab,
    Array.from({ length: 44 }, (_, i) => [Math.sin(i * 2.7) * 10, 0, i * 2 - 42]),
  );
  trees(
    lab,
    Array.from({ length: 54 }, (_, i) => [-30 - 3 * Math.cos(i), 0, 3 * i - 75]),
  );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 42; i++)
      s.box([-18 + side * 6, 0.1, i * 2 - 41], [0.36, 0.15, 2], i % 2 ? 0xf05742 : 0xfff8ea);
    lab.block([-18 + side * 5.5, 2, 7], [0.3, 4, 0.3], 0x234567);
  }
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 2; j++)
      s.box([-23.25 + 0.5 * i, 4 + 0.5 * j, 7], [0.5, 0.5, 0.3], (i + j) % 2 ? 0x14274b : 0xfafafa);
  const v = car(lab, [-18, 1, 26]);
  lab.hint(
    'WASD para conducir. Espacio frena. R vuelve a la salida.',
    'Drive with WASD. Space brakes. R returns to the start.',
  );
  s.on('fixed', (dt) => {
    if (lab.keys.take('reset') || v.body.translation().y < -4) {
      v.body.setTranslation({ x: -18, y: 1, z: 26 }, true);
      v.body.setRotation(new T.Quaternion(), true);
      v.body.setLinvel(new T.Vector3(), true);
      v.body.setAngvel(new T.Vector3(), true);
    }
    drive(lab, v, dt);
  });
  s.on('late', () => {
    lab.chase(v.body, 8, 3, true);
    lab.status(
      Math.round(Math.abs(v.wheels.currentVehicleSpeed()) * 3.6) +
        ' km/h · ' +
        (v.gear < 0 ? 'R' : 'D' + v.gear),
    );
  });
}
