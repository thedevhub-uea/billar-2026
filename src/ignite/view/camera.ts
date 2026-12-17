import * as T from 'three';
import { config } from '../config.ts';
import type { World } from '../sim/world.ts';
import { R, clamp } from '../sim/table.ts';
import type { Shot } from '../sim/cue.ts';
import { TOP_DOWN_FOCAL, mainPointer, startsTopDown, topDownFrame } from './top-down.ts';
const V = T.Vector3;
export const modes = [
  'Orbital',
  'Primera persona',
  'Cine',
  'Macro',
  'Libre',
  'Cenital (2D)',
] as const;
/** Index of the bird's-eye camera in `modes`. */
export const TOP_DOWN = 5;
const UP = new V(0, 1, 0);
export const macroTargets = [
  'Bola',
  'Tejido',
  'Punta',
  'Costura',
  'Cesta',
  'Banda',
  'Contacto en seguimiento',
];
export class Rig {
  camera = new T.PerspectiveCamera(42, 1, 0.01, 35);
  target = new V();
  yaw = 0;
  pitch = 0;
  radius = 0;
  mode = 0;
  follow = -1;
  subject = 0;
  contactEV = 1.5;
  retainEV = false;
  contactFollow = false;
  offset = 0;
  /**
   * Bird's-eye view: it survives scene loads and resets. Touch devices start in it,
   * computers start in 3D; the player can switch with 6 or V either way.
   */
  topDown = startsTopDown(mainPointer());
  /** Where sound is heard from. In the bird's-eye view it stays close to the table. */
  private readonly ear = new T.PerspectiveCamera(42, 1, 0.01, 35);
  get listener(): T.PerspectiveCamera {
    return this.mode === TOP_DOWN ? this.ear : this.camera;
  }
  private contactAim(p: T.Vector3) {
    // Stay below the tangent of the sphere, including at a working distance of 3 mm.
    const inset = 0.00235;
    const h = 0.00013;
    const limit = Math.asin(
      clamp(
        (this.radius * this.radius +
          inset * inset +
          1.6 * inset * this.radius -
          2 * R * (h + 0.00008)) /
          (2 * R * this.radius),
        0.02,
        0.91,
      ),
    );
    this.pitch = clamp(this.pitch, 0.018, limit);
    const x = Math.sin(this.yaw),
      z = Math.cos(this.yaw);
    this.target.set(
      p.x + inset * x + this.offset * 0.001 * z,
      h,
      p.z + inset * z - this.offset * 0.001 * x,
    );
  }
  inspect(point: T.Vector3) {
    this.leaveTop();
    this.follow = -1;
    this.mode = 3;
    this.retainEV = false;
    this.contactFollow = false;
    this.radius = 0.012;
    this.pitch = 0.53;
    this.target.copy(point);
    config.focal = 53;
    this.updateProjection();
  }
  keys = new Set<string>();
  home() {
    if (this.topDown) {
      this.top();
      return;
    }
    this.retainEV = false;
    this.contactFollow = false;
    this.mode = 0;
    this.follow = -1;
    config.focal = 48;
    this.target.set(-0.018, -0.054, 0);
    const portrait = this.camera.aspect < 0.86;
    this.yaw = portrait ? -1.42 : -0.41;
    this.pitch = portrait ? 1.09 : 0.603;
    this.radius = portrait ? 3.29 : 4.56;
    this.updateProjection();
  }
  updateProjection() {
    const c = this.camera;
    c.near = Math.max(0.00006, Math.min(0.035, this.radius * 0.014));
    c.fov = (2 * Math.atan(18 / (config.focal * Math.min(c.aspect, 1.52))) * 180) / Math.PI;
    c.updateProjectionMatrix();
  }
  setMode(index: number, w: World, shot: Shot) {
    this.follow = -1;
    this.retainEV = false;
    this.contactFollow = false;
    if (index === TOP_DOWN) {
      this.topDown = true;
      this.top();
      return;
    }
    this.leaveTop();
    this.mode = index;
    if (index === 0) this.home();
    else if (index === 1) {
      this.target.copy(w.balls[0]!.p);
      this.yaw = shot.angle - Math.PI / 2;
      this.pitch = 0.16;
      this.radius = 0.75;
      config.focal = 40;
    } else if (index === 2) {
      this.target.copy(w.balls[this.subject]!.p);
      this.follow = this.subject;
      this.radius = 0.56;
      this.pitch = 0.29;
      config.focal = 62;
    } else if (index === 3) this.macro(0, w);
    else {
      config.focal = 36;
      this.radius = 0.58;
      this.pitch = 0.12;
      this.yaw = 0;
      this.target.set(0, -0.14, 0.525);
    }
    this.updateProjection();
  }
  macro(index: number, w: World) {
    this.leaveTop();
    this.mode = 3;
    this.contactFollow = index === 6;
    this.retainEV = this.contactFollow;
    this.follow = -1;
    this.pitch = 0.26;
    this.yaw = -0.35;
    config.focal = 55;
    if (!w.balls[this.subject]?.active) this.subject = w.live[0]?.id ?? 0;
    const b = w.balls[this.subject]!;
    if (index === 6) {
      this.follow = b.id;
      this.pitch = 0.086;
      this.radius = 0.017;
      this.offset = 0;
      this.yaw = b.v.lengthSq() > 1e-8 ? -Math.atan2(b.v.z, b.v.x) : 0;
      config.focal = 47;
      config.auto = true;
      this.contactAim(b.p);
    }
    if (index === 0) {
      this.target.copy(b.p);
      this.radius = 0.155;
      this.follow = b.id;
    }
    if (index === 1) {
      this.target.set(b.p.x, 0, b.p.z + 0.043);
      this.radius = 0.016;
      this.pitch = 0.32;
    }
    if (index === 2) {
      this.target.copy(w.balls[0]!.p);
      this.target.x -= R + 0.019;
      this.radius = 0.064;
      this.yaw = 0.38;
    }
    if (index === 3) {
      this.target.set(0.023, 0.048, 0.751);
      this.radius = 0.082;
      this.pitch = 0.68;
    }
    if (index === 4) {
      this.target.set(0, -0.134, 0.695);
      this.radius = 0.425;
      this.pitch = -0.1;
    }
    if (index === 5) {
      this.target.set(0.56, 0.032, 0.635);
      this.radius = 0.132;
      this.yaw = 3;
      this.pitch = 0.23;
    }
    this.updateProjection();
  }
  /** Bird's-eye view: straight down at the whole table. Framed again every frame. */
  private top() {
    this.mode = TOP_DOWN;
    this.follow = -1;
    this.retainEV = false;
    this.contactFollow = false;
    this.target.set(0, 0, 0);
    config.focal = TOP_DOWN_FOCAL;
    this.updateProjection();
  }
  /** Leaves the bird's-eye view: every other camera expects +y up. */
  private leaveTop() {
    this.topDown = false;
    this.camera.up.copy(UP);
  }
  private frameTop() {
    const cam = this.camera;
    config.focal = TOP_DOWN_FOCAL;
    this.updateProjection();
    const { distance, portrait } = topDownFrame(cam.fov, cam.aspect, innerWidth, innerHeight);
    this.radius = distance;
    this.target.set(0, 0, 0);
    // Landscape: the long side across the screen (+x right). Portrait: up the screen.
    cam.up.set(portrait ? -1 : 0, 0, portrait ? 0 : -1);
    cam.position.set(0, distance, 0);
    cam.lookAt(this.target);
    cam.updateMatrixWorld();
    this.ear.position.set(0, 1.2, 0);
    this.ear.quaternion.copy(cam.quaternion);
    this.ear.updateMatrixWorld();
    if (config.auto) config.focus = distance;
  }
  orbit(dx: number, dy: number) {
    if (this.mode === TOP_DOWN) return;
    this.yaw -= dx * 0.005;
    this.pitch = clamp(this.pitch + dy * 0.004, -1.56, 1.56);
    if (this.mode === 4)
      this.target
        .copy(this.camera.position)
        .sub(new V().setFromSphericalCoords(this.radius, Math.PI / 2 - this.pitch, this.yaw));
  }
  pan(dx: number, dy: number) {
    if (this.mode === TOP_DOWN) return;
    this.contactFollow = false;
    this.follow = -1;
    const c = this.camera;
    const k = (2 * this.radius * Math.tan((c.fov * Math.PI) / 360)) / innerHeight;
    this.target
      .addScaledVector(new V().setFromMatrixColumn(c.matrix, 0), -dx * k)
      .addScaledVector(new V().setFromMatrixColumn(c.matrix, 1), dy * k);
  }
  zoom(delta: number) {
    if (this.mode === TOP_DOWN) return;
    if (this.mode === 4) {
      this.target.addScaledVector(this.camera.getWorldDirection(new V()), -delta * 0.00048);
    } else
      this.radius = clamp(
        this.radius * Math.exp(delta * 0.001),
        this.contactFollow ? 0.003 : this.follow >= 0 ? R + 0.001 : 0.001,
        10,
      );
    this.updateProjection();
  }
  frame(w: World, shot: Shot, dt: number) {
    if (this.mode === TOP_DOWN) {
      this.frameTop();
      return;
    }
    const cam = this.camera;
    // Scenes may switch the mode straight from the bird's-eye view, which tilts `up`.
    if (!cam.up.equals(UP)) cam.up.copy(UP);
    if (this.mode === 1) {
      this.yaw = -Math.PI / 2 - shot.angle;
      this.target.copy(w.balls[0]!.p);
    }
    if (this.follow >= 0) {
      const target = w.balls[this.follow]!.p;
      if (this.mode === 2 && this.target.distanceTo(target) > this.radius * 0.5)
        this.target.lerp(target, 1 - (this.radius * 0.5) / this.target.distanceTo(target));
      if (this.contactFollow) this.contactAim(target);
      else this.target.lerp(target, this.mode === 2 && !config.paused ? 1 - Math.exp(-dt * 7) : 1);
    }
    if (this.mode === 2 && !config.paused) this.yaw += dt * 0.15 * config.rate;
    if (this.mode === 4) {
      const d = dt * (this.keys.has('shift') ? 2 : 0.52);
      const k = (x: string) => (this.keys.has(x) ? 1 : 0);
      this.target.addScaledVector(cam.getWorldDirection(new V()), (k('w') - k('s')) * d);
      this.target.addScaledVector(
        new V().setFromMatrixColumn(cam.matrix, 0),
        (k('d') - k('a')) * d,
      );
      this.target.y += d * (k('e') - k('q'));
    }
    cam.position
      .setFromSphericalCoords(this.radius, Math.PI / 2 - this.pitch, this.yaw)
      .add(this.target);
    cam.lookAt(this.target);
    cam.updateMatrixWorld();
    if (config.auto)
      config.focus = Math.max(
        0.0005,
        this.radius - (this.follow >= 0 && !this.contactFollow ? R : 0),
      );
  }
}
