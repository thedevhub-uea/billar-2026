/**
 * The visible cue. It points along the aim, pulls back while charging and makes a short
 * forward stroke when the shot is released. Purely visual: it never touches the balls.
 */
import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  type Object3D,
} from 'three';
import { damp } from '../render/math';

const LENGTH = 1.45;
const GAP = 0.012; // tip distance from the ball at rest
const MAX_PULL = 0.24; // pull back at full power
const ELEVATION = 0.07; // radians, butt raised as in real play
const STROKE_SECONDS = 0.09;

export class CueStick {
  readonly object = new Group();
  private readonly pivot = new Group();
  private pull = 0;
  private stroke = -1;
  private shown = false;
  private opacity = 0;
  private readonly materials: (MeshLambertMaterial | MeshPhongMaterial)[];

  constructor(parent: Object3D) {
    const shaft = new MeshPhongMaterial({ color: '#e9cf9c', shininess: 40, transparent: true });
    const butt = new MeshPhongMaterial({ color: '#3a1b4f', shininess: 60, transparent: true });
    const tip = new MeshLambertMaterial({ color: '#4fa3ff', transparent: true });
    this.materials = [shaft, butt, tip];
    // Built along +x with the tip at x = 0, so rotating the pivot aims it.
    const shaftMesh = new Mesh(new CylinderGeometry(0.0065, 0.0105, LENGTH * 0.62, 16), shaft);
    shaftMesh.rotation.z = Math.PI / 2;
    shaftMesh.position.x = -(LENGTH * 0.62) / 2 - 0.01;
    const buttMesh = new Mesh(new CylinderGeometry(0.0105, 0.0145, LENGTH * 0.38, 16), butt);
    buttMesh.rotation.z = Math.PI / 2;
    buttMesh.position.x = -LENGTH * 0.62 - (LENGTH * 0.38) / 2 - 0.01;
    const tipMesh = new Mesh(new CylinderGeometry(0.0065, 0.0065, 0.01, 12), tip);
    tipMesh.rotation.z = Math.PI / 2;
    tipMesh.position.x = -0.005;
    for (const mesh of [shaftMesh, buttMesh, tipMesh]) mesh.castShadow = true;
    this.pivot.add(shaftMesh, buttMesh, tipMesh);
    this.object.add(this.pivot);
    this.object.name = 'cue-stick';
    this.object.visible = false;
    this.object.renderOrder = 5;
    parent.add(this.object);
  }

  /** Shows the cue at the cue ball, aiming at `angle`, pulled back by `power` (0..1). */
  aim(
    x: number,
    z: number,
    radius: number,
    angle: number,
    power: number,
    spin: { x: number; y: number },
  ): void {
    this.shown = true;
    this.stroke = -1;
    this.object.position.set(x, radius, z);
    this.object.rotation.set(0, -angle, 0);
    this.pullTarget = power * MAX_PULL;
    // Tip offset on the ball face matches the chosen spin.
    this.pivot.position.set(0, spin.y * radius * 0.6, spin.x * radius * 0.6);
    this.radius = radius;
  }

  /** Release: quick forward stroke, then hide. */
  strike(): void {
    if (this.shown) this.stroke = 0;
    this.shown = false;
  }

  hide(): void {
    this.shown = false;
    this.stroke = -1;
  }

  update(dt: number): void {
    if (this.stroke >= 0) {
      this.stroke += dt;
      const k = Math.min(1, this.stroke / STROKE_SECONDS);
      this.pull = this.pullTarget * (1 - k) - 0.01 * k;
      if (k >= 1) this.stroke = -1;
    } else {
      this.pull = damp(this.pull, this.pullTarget, 25, dt);
    }
    const visible = this.shown || this.stroke >= 0;
    this.opacity = damp(this.opacity, visible ? 1 : 0, visible ? 30 : 10, dt);
    this.object.visible = this.opacity > 0.02;
    for (const m of this.materials) m.opacity = this.opacity;
    const back = this.radius + GAP + this.pull;
    this.pivot.rotation.z = -ELEVATION;
    this.pivot.position.x = -back * Math.cos(ELEVATION);
  }

  dispose(): void {
    this.object.traverse((node) => {
      const mesh = node as Mesh;
      mesh.geometry?.dispose();
    });
    for (const m of this.materials) m.dispose();
    this.object.removeFromParent();
  }

  private pullTarget = 0;
  private radius = 0.028575;
}
