import type { World } from './world.ts';
import { initialShot, type Shot } from './cue.ts';
import { R, Z } from './table.ts';
import type { Rig } from '../view/camera.ts';
import { config } from '../config.ts';

export const scenarios = [
  ['Fiber Contact', 'Rodadura sobre el paño a 0,14 m/s'],
  ['Pocket Impact', 'Caída y oscilación de la red'],
  ['Multiple Pocket Balls', 'Seis entradas en la misma cesta'],
  ['Cushion Impact', 'Tres velocidades y ángulos de incidencia'],
  ['Cue Impact', 'Punta, transferencia de impulso y tiza'],
  ['Spin Physics', 'Retroceso, avance y efecto lateral'],
  ['Break Shot', 'Apertura con las quince bolas'],
  ['Photorealism Showcase', 'Recorrido de cámara por el estudio'],
  ['Extreme Macro', 'Inspección del tejido a escala milimétrica'],
  ['Sandbox libre', 'Coloca las bolas y prepara tus tiros'],
];
export class Director {
  index = 9;
  stage = 0;
  scripted = false;
  time = 0;
  cameraOverride = false;
  constructor(
    public w: World,
    public rig: Rig,
    public shot: Shot,
  ) {}
  private roll(i: number, x: number, z: number, vx: number, vz: number) {
    const b = this.w.balls[i]!.reset(x, z);
    b.v.set(vx, 0, vz);
    b.w.set(vz / R, 0, -vx / R);
    return b;
  }
  load(i: number) {
    const { w, rig: r, shot } = this;
    this.index = i;
    this.stage = 0;
    this.scripted = true;
    this.time = 0;
    this.cameraOverride = false;
    w.reset();
    r.home();
    r.subject = 0;
    Object.assign(shot, initialShot);
    config.paused = false;
    config.rate = 1;
    config.auto = true;
    config.exposure = i === 0 ? 1 : 0;
    if (i === 9 || i === 7) {
      const layout = [
        [-0.675, 0.113],
        [-0.194, 0.01],
        [0.69, -0.394],
        [0.177, -0.259],
        [-0.843, -0.28],
        [0.845, 0.218],
        [-0.384, 0.402],
        [1.016, -0.126],
        [0.131, 0.295],
        [0.571, 0.084],
        [-0.539, -0.41],
        [0.375, 0.441],
        [0.943, -0.451],
        [-0.965, 0.337],
        [0.362, -0.084],
        [-0.029, -0.478],
      ];
      layout.forEach(([x, z], id) => w.balls[id]!.reset(x!, z!));
      shot.angle = Math.atan2(-0.103, 0.481);
      if (i === 7) r.mode = 2;
    }
    if (i === 0) {
      this.roll(1, -0.014, 0, 0.14, 0);
      r.mode = 3;
      r.subject = 1;
      r.radius = 0.019;
      r.pitch = 0.11;
      r.yaw = -0.55;
      r.target.set(0, 0.00068, 0.0029);
      config.rate = 0.1;
      config.focal = 45;
    }
    if (i === 1 || i === 2) {
      this.roll(3, 0, 0.197, 0, 1.34);
      r.mode = 0;
      r.target.set(0, -0.076, 0.64);
      r.radius = 0.78;
      r.pitch = 0.08;
      r.yaw = -0.15;
      r.subject = 3;
      config.focal = 42;
      config.rate = i === 1 ? 0.5 : 1;
    }
    if (i === 3) {
      this.roll(2, 0.23, 0.36, 0.19, 0.85);
      r.target.set(0.374, 0.029, Z - 0.067);
      r.radius = 0.49;
      r.pitch = 0.52;
      r.yaw = 2.84;
      r.subject = 2;
      config.rate = 0.5;
    }
    if (i === 4) {
      w.balls[0]!.reset(0, 0);
      r.target.set(-0.03, 0.03, 0);
      r.radius = 0.203;
      r.yaw = -0.21;
      r.pitch = 0.18;
      r.mode = 3;
      shot.power = 0.91;
      shot.vertical = 0.19;
      config.rate = 0.1;
      w.shoot(shot);
    }
    if (i === 5) this.spin(0);
    if (i === 6) {
      w.rack();
      shot.power = 1;
      config.rate = 0.5;
    }
    if (i === 8) {
      w.balls[0]!.reset(0, 0);
      r.macro(1, w);
      r.pitch = 0.54;
      r.radius = 0.01;
    }
    r.updateProjection();
  }
  private spin(stage: number) {
    const { w, rig: r, shot } = this;
    w.reset();
    w.balls[0]!.reset(-0.28, 0);
    w.balls[stage + 1]!.reset(0.06, 0);
    shot.side = stage === 2 ? 0.44 : 0;
    shot.vertical = [-0.46, 0.46, 0][stage]!;
    shot.power = 0.71;
    shot.elevation = stage === 2 ? 18 : 2;
    w.shoot(shot);
    if (!this.cameraOverride) {
      r.target.set(0, 0.014, 0);
      r.radius = 1.38;
      r.pitch = 1.39;
      r.yaw = 0;
    }
    if (stage === 0) config.rate = 0.5;
  }

  // Hit scripted event boundaries exactly, even when a render spans two events.
  advance(dt: number) {
    const { w, rig: r, index: i } = this;
    if (!this.scripted) {
      w.advance(dt);
      return;
    }
    const event =
      i === 2 && this.stage < 5
        ? (this.stage + 1) * 1.12
        : i === 3 && this.stage < 2
          ? 1 + this.stage
          : i === 5 && this.stage < 2
            ? (this.stage + 1) * 2.5
            : i === 6 && !this.stage
              ? 0.49
              : Infinity;
    const end = i === 0 ? 1.14 : i === 4 ? 0.33 : i === 5 ? 7.5 : Infinity;
    const stop = Math.min(end, event);
    if (this.time + dt >= stop) {
      const before = stop - this.time;
      w.advance(before);
      this.time = stop;
      if (stop === end) {
        config.paused = true;
        this.scripted = false;
        return;
      }
      const k = this.stage++;
      if (i === 2)
        this.roll([1, 10, 8, 2, 13][k]!, 0.012 * Math.cos(k * 11), 0.197, 0, 1.25 + 0.13 * k);
      if (i === 3) this.roll(k ? 5 : 3, k ? 0.452 : 0.346, 0.25, k ? -1.24 : 0.42, k ? 4.6 : 2.22);
      if (i === 5) this.spin(this.stage);
      if (i === 6) w.shoot(this.shot);
      this.advance(dt - before);
      return;
    }
    this.time += dt;
    w.advance(dt);
    if (this.cameraOverride) return;
    if (i === 7) this.tour(this.time);
    if (i === 0) r.target.x = Math.max(0, w.balls[1]!.p.x - 0.0036);
    if (i === 1 || i === 2) {
      const t = Math.max(0, Math.min(1, (this.time - 0.25) / 0.29));
      r.pitch = 0.62 - 0.58 * t * t * (3 - 2 * t);
      r.target.y = 0.01 - 0.112 * t * t * (3 - 2 * t);
    }
  }
  private tour(time: number) {
    // seconds, centre XYZ, distance, azimuth, elevation. Camera only.
    const shots = [
      [0, -0.018, -0.054, 0, 4.56, -0.41, 0.603],
      [5, 0, 0.03, 0.1, 2.38, -0.16, 0.41],
      [9, 0.131, 0.029, 0.295, 0.46, -0.57, 0.24],
      [13, 0.131, 0.029, 0.295, 0.186, 0.4, 0.35],
      [16, 0.04, 0.025, 0.59, 0.56, 0.14, 0.71],
      [19, 0, 0.035, 0.681, 0.335, -0.45, 0.66],
      [21, 0, -0.015, 0.716, 0.53, -0.39, 0.21],
      [24, 0, -0.15, 0.728, 0.434, 0.19, -0.01],
      [27, 0, 0.05, 0.683, 0.82, 0.59, 0.52],
      [31, -0.62, 0.029, 0.11, 0.41, 0.69, 0.19],
      [35, -0.699, 0.032, 0.11, 0.188, 0.24, 0.2],
      [39, -0.39, 0.043, 0, 1.26, -0.94, 0.206],
      [44, -0.018, -0.054, 0, 4.56, -0.41, 0.603],
    ];
    const t = time % 44,
      i = shots.findIndex((a) => a[0]! > t);
    const a = shots[i - 1]!,
      b = shots[i]!,
      u = (t - a[0]!) / (b[0]! - a[0]!),
      f = u * u * (3 - 2 * u);
    const mix = (k: number) => a[k]! + (b[k]! - a[k]!) * f;
    const r = this.rig;
    r.target.set(mix(1), mix(2), mix(3));
    r.radius = mix(4);
    r.yaw = mix(5);
    r.pitch = mix(6);
    r.updateProjection();
  }
}
