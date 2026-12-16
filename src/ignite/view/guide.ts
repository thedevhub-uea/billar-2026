import * as T from 'three';
import { R, X, Z } from '../sim/table.ts';
import type { World } from '../sim/world.ts';
import type { Shot } from '../sim/cue.ts';
import { config } from '../config.ts';

// Optical line of aim on the slate, explicitly separate from the simulated flight.
export class AimLine extends T.Group {
  line: T.Line<T.BufferGeometry, T.LineDashedMaterial>;
  ghost: T.Mesh;
  constructor() {
    super();
    const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
    this.line = new T.Line(
      geo,
      new T.LineDashedMaterial({
        color: 0xfff1cc,
        dashSize: 0.015,
        gapSize: 0.012,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
    );
    this.line.frustumCulled = false;
    this.ghost = new T.Mesh(
      new T.RingGeometry(R - 0.0015, R, 72),
      new T.MeshBasicMaterial({
        color: 0xfff1cc,
        transparent: true,
        opacity: 0.66,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    this.ghost.rotation.x = -Math.PI * 0.5;
    this.add(this.ghost, this.line);
  }
  update(w: World, s: Shot) {
    this.visible = config.guide && w.canShoot();
    if (!this.visible) return;
    const p = w.balls[0]!.p,
      dx = Math.cos(s.angle),
      dz = Math.sin(s.angle);
    const travel = (x: number, v: number, max: number) =>
      Math.abs(v) < 1e-9 ? Infinity : Math.abs((Math.sign(v) * (max - R) - x) / v);
    let d = Math.min(travel(p.x, dx, X), travel(p.z, dz, Z));
    for (const b of w.balls) {
      if (!b.active || !b.id || b.bag >= 0 || b.p.y > 3 * R) continue;
      const x = b.p.x - p.x,
        z = b.p.z - p.z,
        forward = x * dx + z * dz,
        side = x * dz - z * dx;
      if (forward > 0 && Math.abs(side) < 2 * R)
        d = Math.min(d, forward - Math.sqrt(4 * R * R - side * side));
    }
    this.ghost.position.set(p.x + d * dx, 0.00065, p.z + d * dz);
    const buffer = this.line.geometry.attributes.position;
    buffer!.setXYZ(0, p.x, 0.00065, p.z);
    buffer!.setXYZ(1, this.ghost.position.x, 0.00065, this.ghost.position.z);
    buffer!.needsUpdate = true;
    if (!this.line.geometry.attributes.lineDistance) this.line.computeLineDistances();
    else {
      const dist = this.line.geometry.attributes.lineDistance;
      dist.setX(1, d);
      dist.needsUpdate = true;
    }
  }
}
