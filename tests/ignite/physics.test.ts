import { snapshot } from '../../src/ignite/sim/replay.ts';
import { pockets, X } from '../../src/ignite/sim/table.ts';
import { Director } from '../../src/ignite/sim/scenarios.ts';
import { Rig } from '../../src/ignite/view/camera.ts';
import { config } from '../../src/ignite/config.ts';
import { test } from 'vitest';
import { Vector3 as V } from 'three';
import { Ball } from '../../src/ignite/sim/ball.ts';
import { collide, World } from '../../src/ignite/sim/world.ts';
import { initialShot, strike } from '../../src/ignite/sim/cue.ts';
import { G, R, Z, M, random } from '../../src/ignite/sim/table.ts';
test('ignite-physics.test', () => {
  let count = 0;
  function check(condition: boolean, label: string, ...values: unknown[]) {
    if (!condition) throw Error(label + ' ' + JSON.stringify(values));
    count++;
    console.info('✓', label, ...values);
  }
  const w = new World(),
    a = w.balls[0]!,
    b = w.balls[1]!;
  a.reset(0, 0).v.x = 2;
  b.reset(R * 2 - 1e-8, 0);
  collide(a, b);
  check(Math.abs(b.v.x - 1.945) < 1e-8, 'Choque frontal, v2', b.v.x);
  const rand = random();
  let gain = 0,
    error = 0,
    spin = 0;
  for (let k = 0; k < 2000; k++) {
    const v = () => new V(rand() - 0.5, rand() - 0.5, rand() - 0.5);
    a.p
      .copy(v())
      .normalize()
      .multiplyScalar(2 * R - 1e-10);
    b.p.setScalar(0);
    a.v.copy(v()).multiplyScalar(8);
    b.v.copy(v()).multiplyScalar(6);
    a.w.copy(v()).multiplyScalar(230);
    b.w.copy(v()).multiplyScalar(90);
    const before = a.energy + b.energy,
      m = a.v.clone().add(b.v),
      old = a.w.clone();
    if (collide(a, b) > 0) spin = Math.max(spin, old.distanceTo(a.w));
    gain = Math.max(gain, a.energy + b.energy - before);
    error = Math.max(error, m.sub(a.v).sub(b.v).length() * M);
  }
  check(
    gain < 1e-10 && error < 1e-10 && spin > 1,
    '2000 pares oblicuos, ganancia J, error kg·m/s, transferencia rad/s',
    gain,
    error,
    spin,
  );
  w.reset();
  a.reset(0, 0, 0.4);
  w.advance(0.1);
  check(Math.abs(a.p.y - (0.4 - G * 0.005)) < 0.001, 'Gravedad, altura a 100 ms', a.p.y);
  w.reset();
  a.reset(0, 0).v.x = 1;
  w.advance(0.05);
  check(
    Math.abs(a.v.x - (1 - 0.2 * G * 0.05)) < 0.001 && a.slip > 0.3,
    'Deslizamiento v y slip',
    a.v.x,
    a.slip,
  );
  w.advance(0.1);
  check(
    Math.abs(a.v.x + R * a.w.z) < 1e-6 && Math.abs(a.v.x - 5 / 7) < 0.002,
    'Rodadura pura v, ωz',
    a.v.x,
    a.w.z,
  );
  check(w.cloth.active.size > 50, 'Celdas afectadas', w.cloth.active.size);
  w.advance(9);
  check(a.energy < 1e-8, 'Reposo', a.energy);
  w.reset();
  a.reset(0.4, Z - 0.1).v.z = 3;
  w.advance(0.04);
  check(a.v.z < 0 && a.energy < 0.5 * M * 9, 'Rebote y disipación en banda', a.v.z, a.energy);
  w.reset();
  a.reset(-0.5, 0);
  strike(a, { ...initialShot, elevation: 40 });
  w.advance(0.08);
  check(a.p.y > 2 * R, 'Salto elevado', a.p.y);
  for (const vertical of [-0.45, 0.45]) {
    w.reset();
    a.reset(-0.13, 0);
    b.reset(0, 0);
    strike(a, { ...initialShot, elevation: 0, vertical });
    w.advance(0.25);
    check(vertical * a.v.x > 0, 'Efecto vertical y v posterior', vertical, a.v.x);
  }
  for (const velocity of [0.55, 1.9, 5, 9]) {
    w.reset();
    a.reset(0, 0.41);
    a.v.z = velocity;
    a.w.x = velocity / R;
    w.advance(2);
    check(
      a.bag === 0 && a.p.y < -0.1 && a.p.y > -0.28 && w.nets[0]!.peak > 0.005,
      'Entrada a ' + velocity + ' m/s, y final y extensión máxima',
      a.p.y,
      w.nets[0]!.peak,
      a.bag,
    );
  }
  w.reset();
  for (let i = 0; i < 8; i++) {
    const c = w.balls[i]!.reset(0.005 * Math.sin(i), 0.3);
    c.v.z = 1.35;
    c.w.x = 1.35 / R;
    w.advance(0.8);
  }
  w.advance(4);
  let min = Infinity;
  for (const x of w.live)
    for (const y of w.live) if (x.id !== y.id) min = Math.min(min, x.p.distanceTo(y.p));
  check(
    w.nets[0]!.load === 8 && w.nets[0]!.offset.y < -0.022 && min > 2 * R - 0.002 && w.energy < 0.01,
    '8 bolas en cesta, carga, flecha, distancia mínima, J',
    w.nets[0]!.load,
    w.nets[0]!.offset.y,
    min,
    w.energy,
  );
  function breakAt(fps: number) {
    w.rack();
    w.shoot({ ...initialShot, power: 1 });
    let max = 0;
    for (let i = 0; i < 3 * fps; i++) {
      w.advance(1 / fps);
      max = Math.max(max, w.energy);
    }
    check(
      max < 0.27 * 7.06 ** 2 &&
        w.live.every((x) => Number.isFinite(x.energy) && x.p.y > -0.81) &&
        w.live.filter((x) => x.p.distanceTo(new V(0.7, 0, 0)) > 0.21).length > 9,
      'Apertura a ' + fps + ' fps, pico J',
      max,
    );
    return w.live.map((x) => [...x.p, ...x.v, ...x.w, ...x.q]);
  }
  const ref = JSON.stringify(breakAt(30));
  for (const fps of [60, 144, 240])
    check(ref === JSON.stringify(breakAt(fps)), 'Mismo estado final a ' + fps);

  for (let i = 0; i < 6; i++) {
    w.reset();
    const center = pockets[i]!,
      dir = new V(Math.sign(center.x), 0, Math.sign(center.z)).normalize();
    a.reset(center.x - 0.26 * dir.x, center.z - 0.26 * dir.z)
      .v.copy(dir)
      .multiplyScalar(1.7);
    w.advance(1.4);
    check(a.bag === i && a.p.y < -0.151, 'Captura de la tronera ' + i, a.p.toArray());
  }
  for (const hz of [480, 720, 1440]) {
    w.reset();
    w.hz = hz;
    w.iterations = hz === 480 ? 3 : hz === 720 ? 5 : 10;
    let escaped = 0,
      netPeak = 0;
    for (let k = 0; k < 16; k++) {
      const ball = w.balls[k]!.reset(0.008 * Math.cos(k), 0.25);
      ball.v.z = 1.5;
      ball.w.x = 1.5 / R;
      w.advance(0.65);
      for (const x of w.live) if (x.p.y < -0.32 || x.p.y > 0.06 || x.bag !== 0) escaped++;
      netPeak = Math.max(netPeak, w.nets[0]!.peak);
    }
    w.advance(5);
    let minDist = 1;
    for (const x of w.live)
      for (const y of w.live) if (x !== y) minDist = Math.min(minDist, x.p.distanceTo(y.p));
    check(
      w.nets[0]!.load === 16 &&
        escaped === 0 &&
        minDist > 0.054 &&
        netPeak < 0.095 &&
        w.energy < 0.02,
      'Cesta llena a ' + hz + ' Hz. Separación, extensión, energía',
      [minDist, netPeak, w.energy, escaped],
    );
  }
  w.hz = 720;
  w.iterations = 5;
  w.reset();
  a.reset(-0.9, 0);
  const s = { ...initialShot, side: 0.42, elevation: 28, power: 0.57 };
  strike(a, s);
  const squirt = a.v.z / a.v.x;
  w.advance(0.36);
  check(
    Math.abs(squirt) > 0.005 && Math.abs(a.v.z / a.v.x - squirt) > 0.02,
    'Desvío lateral inicial y posterior',
    squirt,
    a.v.z / a.v.x,
  );
  w.rack();
  const repeat = snapshot(w, s);
  const state = () => JSON.stringify(w.live.map((x) => [x.p, x.v, x.w, x.q, x.bag]));
  w.shoot(s);
  w.advance(2.8);
  const before = state();
  repeat();
  w.advance(2.8);
  check(state() === before, 'Repetición determinista del tiro');
  w.reset();
  a.reset(0.08, 0.02);
  const initial = a.q.clone();
  a.v.x = 0.75;
  a.w.z = -0.75 / R;
  w.advance(0.54);
  const theta = (a.p.x - 0.08) / R;
  check(
    initial
      .setFromAxisAngle(new V(0, 0, 1), -theta)
      .multiply(new Ball(0).reset(0, 0).q)
      .angleTo(a.q) < 0.003,
    'Rotación visual acumulada por distancia',
    theta,
  );
  const director = new Director(w, new Rig(), { ...initialShot });
  for (const [i, duration] of [
    [0, 1],
    [1, 1.3],
    [2, 7.4],
    [3, 3.8],
    [4, 0.34],
    [5, 7.6],
    [6, 2.4],
    [7, 4],
    [8, 1],
    [9, 1],
  ]) {
    director.load(i!);
    const log: string[] = [];
    w.onImpact = (e) => log.push(e.kind);
    for (let tick = 0; tick < duration! * 60; tick++) if (!config.paused) director.advance(1 / 60);
    const ok = [
      w.cloth.active.size > 40,
      w.nets[0]!.load === 1,
      w.nets[0]!.load === 6,
      log.filter((k) => k === 'rail').length >= 3,
      log.includes('cue'),
      log.filter((k) => k === 'cue').length === 3,
      log.filter((k) => k === 'ball').length >= 10,
      director.rig.radius < 3.6,
      director.rig.radius <= 0.01,
      w.live.length === 16,
    ][i!];
    check(ok!, 'Escenario ' + String.fromCharCode(i! + 65), log.length);
  }

  w.onImpact = undefined;
  const sample = random(7);
  let escaped = 0,
    fly = 0,
    added = 0;
  for (let test = 0; test < 180; test++) {
    w.reset();
    w.hz = [480, 720, 1440][test % 3]!;
    const angle = sample() * Math.PI * 2,
      speed = 0.2 + sample() * 9;
    a.reset((sample() - 0.5) * 2.4, (sample() - 0.5) * 1.13);
    a.v.set(Math.sin(angle) * speed, 0, Math.cos(angle) * speed);
    a.w.set((sample() - 0.5) * 220, (sample() - 0.5) * 220, (sample() - 0.5) * 220);
    const start = a.energy;
    let peak = 0;
    for (let j = 0; j < 90; j++) {
      w.advance(0.025);
      peak = Math.max(peak, a.p.y);
      if (a.bag >= 0) break;
      added = Math.max(added, a.energy + M * G * (a.p.y - R) - start);
      if (Math.abs(a.p.x) > X + 0.1 || Math.abs(a.p.z) > Z + 0.1 || a.p.y < -0.028) {
        if (peak > 0.048 + R) fly++;
        else escaped++;
        break;
      }
    }
  }
  check(
    added < 0.00001 && escaped === 0,
    '180 tiros aleatorios. Fugas, saltos altos, ganancia mecánica',
    [escaped, fly, added],
  );
  w.reset();
  a.reset(0, 0.35).v.z = 1.6;
  w.advance(4);
  check(w.nets[0]!.asleep && a.bag === 0, 'Reposo de cesta con carga');
  w.place(0, 0, 0);
  w.advance(2);
  check(
    w.nets[0]!.offset.length() < 0.001 && w.nets[0]!.load === 0,
    'Recuperación tras descargar la red',
  );
  director.load(2);
  director.advance(0.36);
  director.cameraOverride = true;
  director.rig.pitch = 1.3;
  director.advance(6.6);
  check(
    w.nets[0]!.load === 6 && director.rig.pitch === 1.3,
    'La cámara manual conserva la secuencia de entradas',
  );
  function scheduled(fps: number) {
    director.load(3);
    for (let tick = 0; tick < 4 * fps; tick++) director.advance(1 / fps);
    return state();
  }
  check(scheduled(30) === scheduled(144), 'Programación de bandas a 30 y 144 fps');
  console.info(count, 'pruebas físicas y de escenarios superadas');
}, 180000);
