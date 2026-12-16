import { Particles, random } from '@ignite/sdk';
import { Three as T } from '@ignite/sdk/graphics';
import { el, tr, type Lab } from './lab';
export function run(lab: Lab) {
  const s = lab.stage,
    rng = random(788),
    input = el<HTMLInputElement>('level');
  input.hidden = false;
  input.value = '28';
  const pools = [0xff713b, 0x5fffd9, 0xffcc53].map((color) => {
    const pool = new Particles(20000);
    s.points(pool, color, 0.075);
    return pool;
  });
  s.day(0.65);
  s.box([0, -0.15, 0], [22, 0.3, 22], 0x263957);
  s.camera.position.set(0, 5, 12);
  s.camera.lookAt(0, 2, 0);
  s.on('fixed', (dt) => {
    pools.forEach((pool, i) => {
      const a = lab.time * 1.4 + (i * 2 * Math.PI) / 3;
      const n = Number(input.value) * 2;
      for (let j = 0; j < n; j++)
        pool.emit(
          3 * Math.cos(a),
          0.2,
          3 * Math.sin(a),
          rng() * 4 - 2,
          rng() * 8 + 3,
          rng() * 4 - 2,
          0.65 + rng() * 1.65,
        );
      pool.step(dt, -13, 0.25, 0.04);
    });
    if (lab.keys.take('jump')) lab.burst(new T.Vector3(0, 3, 0));
    lab.status(pools.reduce((n, p) => n + p.count, 0) + tr(' partículas', ' particles'));
  });
  lab.hint(
    'Ajusta la emisión. Espacio crea una ráfaga.',
    'Adjust emission. Space triggers a burst.',
  );
}
