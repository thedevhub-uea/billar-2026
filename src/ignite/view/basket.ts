import * as T from 'three';
import type { Net } from '../sim/net.ts';
const a = new T.Vector3(),
  b = new T.Vector3(),
  dir = new T.Vector3(),
  u = new T.Vector3(),
  v = new T.Vector3(),
  up = new T.Vector3(0, 1, 0);
const cords = 16,
  levels = 12,
  sides = 8,
  pieces = 3;
// Interlaced diamond lattice, rendered as continuous swept cords with a braid height map.
export class Basket extends T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> {
  previous = false;
  constructor(
    public net: Net,
    mat: T.MeshStandardMaterial,
  ) {
    const geo = new T.BufferGeometry(),
      indices = [],
      uv = [];
    const count = cords * 2 * (levels * pieces + 1) * (sides + 1);
    geo.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    );
    geo.setAttribute(
      'normal',
      new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    );
    for (let i = 0; i < cords * 2; i++)
      for (let j = 0; j <= levels * pieces; j++)
        for (let k = 0; k <= sides; k++) {
          const n = uv.length / 2;
          uv.push(j * 0.5, k / sides);
          if (k < sides && j < levels * pieces)
            indices.push(n, n + 1, n + sides + 1, n + 1, n + sides + 2, n + sides + 1);
        }
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const shade = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const n = Math.floor(i / (sides + 1));
      const value = 0.79 + 0.13 * Math.sin(n * 9.71) + 0.08 * Math.sin(n * 0.18);
      shade.set([value, value * 0.97, value * 0.88], i * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(shade, 3));
    geo.setIndex(indices);
    super(geo, mat);
    this.frustumCulled = false;
    this.castShadow = this.receiveShadow = true;
    this.update(true);
  }
  point(i: number, j: number, out: T.Vector3) {
    const s = i < cords ? 1 : -1;
    const angle = (Math.PI * 2 * (i + (s * j) / (pieces * 2))) / cords;
    this.net.point(angle, j / (levels * pieces), out);
    const weave = s * 0.00128 * Math.cos((Math.PI * j) / pieces);
    out.x += weave * Math.cos(angle);
    out.z += weave * Math.sin(angle);
  }
  update(force = false) {
    const moving = !this.net.asleep && (this.net.load > 0 || this.net.offset.lengthSq() > 1e-10);
    if (!force && !moving && !this.previous) return;
    this.previous = moving;
    const p = this.geometry.attributes.position,
      n = this.geometry.attributes.normal;
    let index = 0;
    for (let i = 0; i < cords * 2; i++)
      for (let j = 0; j <= levels * pieces; j++) {
        this.point(i, Math.max(0, j - 1), a);
        this.point(i, Math.min(j + 1, levels * pieces), b);
        dir.subVectors(b, a).normalize();
        u.crossVectors(dir, up).normalize();
        v.crossVectors(dir, u);
        this.point(i, j, a);
        const r = j % pieces === 0 ? 0.00194 : 0.00146;
        for (let k = 0; k <= sides; k++) {
          const ang = (k / sides) * Math.PI * 2;
          b.copy(u).multiplyScalar(Math.cos(ang)).addScaledVector(v, Math.sin(ang));
          n!.setXYZ(index, b.x, b.y, b.z);
          b.multiplyScalar(r).add(a);
          p!.setXYZ(index++, b.x, b.y, b.z);
        }
      }
    p!.needsUpdate = n!.needsUpdate = true;
  }
}
