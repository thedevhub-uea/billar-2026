import { Quaternion, Vector3 as V } from 'three';
import { R, I, M, X, Z, pockets, holeRadius } from './table.ts';
export class Ball {
  p = new V(0, R, 0);
  v = new V();
  w = new V();
  q = new Quaternion();
  bag = -1;
  onCloth = false;
  supported = false;
  slip = 0;
  active = false;
  /** Cushion restitution and rolling resistance multipliers. 1 is the plain ball. */
  bounce = 1;
  glide = 1;
  constructor(public id: number) {}
  reset(x: number, z: number, y = R) {
    this.active = true;
    this.bag = -1;
    this.p.set(x, y, z);
    this.v.setScalar(0);
    this.w.setScalar(0);
    this.q.setFromAxisAngle(new V(0, 1, 0), -0.35 + Math.sin(7 * this.id) * 0.8);
    this.q.multiply(
      new Quaternion().setFromAxisAngle(new V(1, 0, 0), -0.38 + 0.45 * Math.sin(this.id * 21)),
    );
    this.q.multiply(
      new Quaternion().setFromAxisAngle(new V(0, 0, 1), 0.68 * Math.cos(this.id * 3.71)),
    );
    this.onCloth =
      y === R &&
      Math.abs(x) <= X &&
      Math.abs(z) <= Z &&
      !pockets.some((q) => Math.hypot(x - q.x, z - q.z) < holeRadius);
    this.supported = false;
    this.slip = 0;
    return this;
  }
  get energy() {
    return 0.5 * (M * this.v.lengthSq() + I * this.w.lengthSq());
  }
  impulse(j: V, r: V) {
    this.v.addScaledVector(j, 1 / M);
    this.w.addScaledVector(cross.crossVectors(r, j), 1 / I);
  }
  surface(r: V, out: V) {
    return out.crossVectors(this.w, r).add(this.v);
  }
  rotate(dt: number) {
    const rate = this.w.length();
    if (rate > 1e-8)
      this.q
        .premultiply(delta.setFromAxisAngle(axis.copy(this.w).multiplyScalar(1 / rate), rate * dt))
        .normalize();
  }
}
const cross = new V(),
  axis = new V(),
  delta = new Quaternion();
