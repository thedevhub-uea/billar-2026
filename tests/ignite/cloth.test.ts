import { test } from 'vitest';
import { World } from '../../src/ignite/sim/world.ts';
import { R } from '../../src/ignite/sim/table.ts';
import { snapshot } from '../../src/ignite/sim/replay.ts';
import { initialShot } from '../../src/ignite/sim/cue.ts';
import { validate, preset, limitDensity, presets } from '../../src/ignite/fiber-settings.ts';
import { playingArea, clothTiles } from '../../src/ignite/view/coverage.ts';

test('ignite-cloth.test', () => {
  let passed = 0;
  function check(condition: boolean, label: string, observed: unknown = '') {
    if (!condition) throw Error(label + ' ' + JSON.stringify(observed));
    console.info('✓', label, ...(observed === '' ? [] : [observed]));
    passed++;
  }
  const w = new World(),
    cloth = w.cloth,
    a = w.balls[0]!;
  const t = 1 / 1440;
  w.hz = 1440;
  function reset() {
    w.reset();
    cloth.configure(preset('Realistic'), 0);
    return a.reset(0, 0);
  }
  function sample(v: number, wx: number, wy: number, wz: number) {
    reset().v.x = v;
    a.w.set(wx, wy, wz);
    w.advance(t);
    return cloth.state(a.p.x, a.p.z, w.time);
  }
  const still = sample(0, 0, 0, 0);
  check(
    still.pressure > 0.3 && still.x === 0 && still.z === 0,
    'Inmóvil · compresión sin arrastre',
    still,
  );
  w.advance(0.45);
  check(
    cloth.stamps < 16 && cloth.state(0, 0, w.time).pressure > 0.3,
    'La carga estática permanece sin recalcularla en cada subpaso',
    cloth.stamps,
  );
  const roll = sample(0.15, 0, 0, -0.15 / R);
  const slide = sample(0.15, 0, 0, 0);
  const back = sample(0.15, 0, 0, 0.15 / R);
  const top = sample(0.15, 0, 0, -0.42 / R);
  check(
    roll.x > 0 && slide.x > roll.x * 2 && back.x > slide.x && top.x < 0,
    'Rodadura, deslizamiento, retroceso y avance con inversión del deslizamiento',
    [roll.x, slide.x, back.x, top.x],
  );
  const cross = sample(0.11, 9, 0, 0);
  check(
    cross.x > 0 && cross.z < 0,
    'La velocidad angular desvía la huella respecto al centro',
    cross,
  );
  sample(0, 0, 120, 0);
  const one = cloth.state(-0.0006, -0.0006, w.time),
    two = cloth.state(0.0006, 0.0006, w.time);
  check(
    one.x < 0 && one.z > 0 && two.x > 0 && two.z < 0,
    'Efecto lateral · cizalla opuesta a ambos lados',
    [one, two],
  );
  reset().p.y = R + 0.0002;
  w.advance(t);
  check(!a.onCloth && !cloth.active.size, 'Elevación de 0,2 mm sin contacto');
  reset().p.y = R + 0.24;
  w.advance(0.1);
  check(!a.onCloth && !cloth.active.size, 'En vuelo sin presión ni rastro');
  w.advance(0.13);
  check(
    !a.onCloth && cloth.active.size > 0 && cloth.measure(w.time).peak > 0.6,
    'La carga de impacto deja huella tras el rebote',
    cloth.measure(w.time),
  );
  reset().p.x = -0.8;
  a.v.x = 10;
  cloth.configure({ ...cloth.settings, hz: 240 }, w.time);
  w.advance(0.1);
  let gaps = 0;
  for (let j = 0; j < 860; j++)
    if (cloth.state(-0.79 + j / 1000, 0, w.time).pressure < 0.03) gaps++;
  check(!gaps && cloth.trail.size > 65, 'Barrido de alta velocidad a 10 m/s y 240 Hz', [
    gaps,
    cloth.trail.size,
  ]);
  const here = cloth.state(-0.54, 0, w.time);
  const next = cloth.state(-0.54, 0, w.time + cloth.tau);
  check(
    Math.abs(next.pressure / here.pressure - 1 / Math.E) < 1e-6,
    'Recuperación exponencial en una constante de tiempo',
    next.pressure / here.pressure,
  );
  cloth.prune(w.time + 6.001 * cloth.tau);
  check(!cloth.trail.size && !cloth.active.size, 'Final de la recuperación y limpieza');
  reset();
  for (const b of w.balls) {
    b.reset((b.id - 8) * 0.104, 0);
    b.v.z = 0.08 + b.id * 0.009;
    b.w.y = 4;
  }
  w.advance(0.05);
  check(
    w.balls.every((b) => b.onCloth && cloth.state(b.p.x, b.p.z, w.time).pressure > 0.24),
    'Dieciséis contactos simultáneos',
    cloth.active.size,
  );
  reset().v.z = 0.23;
  w.advance(0.1);
  const before = cloth.state(0, 0.01, w.time).pressure;
  cloth.configure({ ...cloth.settings, resolution: 4096, recovery: 0.9 }, w.time);
  check(
    Math.abs(cloth.state(0, 0.01, w.time).pressure - before) < 0.00001,
    'Cambiar resolución y recuperación conserva la huella',
    before,
  );
  cloth.configure({ ...cloth.settings, resolution: 1024 }, w.time);
  check(cloth.state(0, 0.01, w.time).pressure > 0, 'Submuestreo de una huella activa');
  reset();
  w.advance(0.02);
  w.place(0, 0.025, 0);
  w.advance(0.01);
  check(!cloth.state(0.012, 0, w.time).pressure, 'La recolocación no crea un surco intermedio');
  reset();
  cloth.enabled = false;
  a.v.x = 0.3;
  w.advance(0.1);
  check(
    !cloth.active.size && a.p.x > 0 && a.onCloth,
    'Simulación apagada conserva la dinámica de la esfera',
  );
  reset();
  cloth.configure({ ...cloth.settings, persistent: false }, 0);
  a.v.x = 0.3;
  w.advance(0.1);
  check(
    a.onCloth && !cloth.active.size && !cloth.trail.size,
    'Modo sin memoria · contacto instantáneo sin rastro',
  );
  reset();
  a.v.x = 0.12;
  a.w.y = 19;
  w.advance(0.003);
  const base = cloth.state(a.p.x, 0, w.time);
  reset();
  cloth.configure({ ...cloth.settings, stiffness: 4, damping: 2 }, 0);
  a.v.x = 0.12;
  a.w.y = 19;
  w.advance(0.003);
  check(
    cloth.state(a.p.x, 0, w.time).pressure < base.pressure * 0.6 && cloth.tau === 1.65,
    'Rigidez y amortiguación independientes',
  );
  reset();
  w.advance(0.02);
  const shot = { ...initialShot };
  const replay = snapshot(w, shot);
  const physical = () =>
    JSON.stringify([
      a.p,
      a.w,
      cloth.active.size,
      cloth.state(0, 0, w.time),
      cloth.state(0.05, 0, w.time),
    ]);
  w.shoot(shot);
  w.advance(0.33);
  const saved = physical();
  cloth.configure(preset('Performance'), w.time);
  replay();
  w.advance(0.33);
  check(physical() === saved, 'La repetición restaura los parámetros, el movimiento y las huellas');
  function run(hz: number) {
    reset().v.x = 0.3;
    a.w.set(6, 5, -12);
    for (let i = 0; i < hz; i++) w.advance(1 / hz);
    return physical();
  }
  check(run(30) === run(144), 'Campo idéntico al agrupar los pasos físicos a 30 o 144 Hz');
  for (const name of presets) validate(preset(name), 4096);
  let rejected = 0;
  for (const changes of [
    { density: NaN },
    { segments: 1.9 },
    { resolution: 8192 },
    { density: limitDensity + 0.1 },
    { near: 4, far: 2 },
    { hz: 0 },
  ]) {
    try {
      validate({ ...preset('Realistic'), ...changes }, 16384);
    } catch {
      rejected++;
    }
  }
  check(rejected === 6, 'Límites de representación y parámetros inválidos rechazados');
  check(
    clothTiles === 19980 && playingArea > 3.21848 && playingArea < 3.21851,
    'Área textil con las seis troneras',
    [clothTiles, playingArea],
  );
  reset().p.x = -0.8;
  a.v.x = 9;
  cloth.configure({ ...cloth.settings, hz: 30 }, w.time);
  w.advance(0.11);
  let missed = 0;
  for (let j = 0; j < 800; j++)
    if (cloth.state(-0.79 + j / 1000, 0, w.time).pressure < 0.03) missed++;
  check(!missed, 'Muestreo a 30 Hz sin saltos en el tramo barrido a 9 m/s', missed);
  w.hz = 960;
  reset().v.x = 0.3;
  a.w.z = -0.3 / R;
  cloth.configure({ ...cloth.settings, hz: 720, precision: 1 }, 0);
  w.advance(0.5);
  check(
    Math.abs(cloth.stamps - 360) <= 1,
    'Fase de muestreo a 720 Hz con física de 960 Hz',
    cloth.stamps,
  );
  reset();
  w.advance(0.1);
  check(cloth.measure(w.time).recovering === 0, 'Una bola quieta no cuenta como zona descargada');
  a.active = false;
  w.advance(10.3);
  check(!cloth.active.size && !cloth.trail.size, 'Recuperación sin cámara ni bucle de renderizado');
  console.info(passed, 'pruebas textiles superadas');
}, 180000);
