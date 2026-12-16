import * as T from 'three';
import { config } from '../config.ts';
import { R, segments } from '../sim/table.ts';
import type { World } from '../sim/world.ts';
const V = T.Vector3;
export class Debug {
  helpers = new T.Group();
  lines = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xffcb57, depthTest: false, transparent: true }),
  );
  normal = new T.MeshNormalMaterial();
  wire = new T.MeshBasicMaterial({ wireframe: true, color: 0x79d6d3 });
  map = new Map<T.Mesh, T.Material>();
  constructor(
    public scene: T.Scene,
    public w: World,
  ) {
    scene.add(this.helpers, this.lines);
    this.lines.renderOrder = 9;
    this.lines.frustumCulled = false;
    this.lines.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(18000), 3));
    for (let i = 0; i < w.balls.length; i++) {
      const sp = new T.Mesh(new T.SphereGeometry(R * 1.005, 18, 14), this.wire);
      this.helpers.add(sp);
    }
  }
  set(mode: number) {
    for (const [o, mat] of this.map) {
      if (o.material !== this.normal && o.material !== this.wire)
        (o.material as T.Material).dispose();
      o.material = mat;
    }
    this.map.clear();
    this.scene.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        o.parent === this.helpers ||
        o.geometry.isInstancedBufferGeometry
      )
        return;
      if (mode === 1 || mode === 2 || (mode === 3 && o.material.isMeshStandardMaterial)) {
        this.map.set(o, o.material);
        if (mode === 3)
          o.material = new T.MeshBasicMaterial({
            color: new T.Color().setScalar(o.material.roughness ** 2),
          });
        else o.material = mode === 1 ? this.wire : this.normal;
      }
    });
    config.view = mode;
  }
  update() {
    const { w } = this,
      m = config.view;
    this.helpers.visible = m === 5;
    this.lines.visible = (m >= 5 && m <= 8) || m === 10;
    if (!this.lines.visible) return;
    let i = 0;
    const p = this.lines.geometry.attributes.position;
    const segment = (a: T.Vector3, b: T.Vector3) => {
      p!.setXYZ(i++, a.x, a.y, a.z);
      p!.setXYZ(i++, b.x, b.y, b.z);
    };
    for (const b of w.balls) {
      const h = this.helpers.children[b.id]!;
      h.visible = b.active;
      if (!b.active) continue;
      h.position.copy(b.p);
      if (m === 7 || m === 8) {
        const end = b.p.clone().addScaledVector(m === 7 ? b.v : b.w, m === 7 ? 0.13 : 0.002);
        segment(b.p, end);
        if (m === 8) segment(b.p, b.p.clone().add(new V(0.042, 0, 0).applyQuaternion(b.q)));
      }
      if (m === 6 && b.supported) segment(b.p, b.p.clone().setY(0));
    }
    if (m === 5) for (const { a, d } of segments) segment(a, a.clone().add(d));
    if (m === 6)
      for (const e of w.events)
        if (w.time - e.time < 0.72) {
          segment(e.p, e.p.clone().addScaledVector(e.direction, 0.09));
          segment(e.p.clone().addScalar(-0.005), e.p.clone().addScalar(0.005));
        }
    if (m === 10)
      for (const net of w.nets)
        for (let k = 0; k < 16; k++)
          for (let j = 0; j < 12; j++) {
            const a = (k * Math.PI) / 8;
            segment(net.point(a, j / 12, new V()), net.point(a, (j + 1) / 12, new V()));
            segment(net.point(a, j / 12, new V()), net.point(a + Math.PI / 8, j / 12, new V()));
          }
    p!.needsUpdate = true;
    this.lines.geometry.setDrawRange(0, i);
  }
}
