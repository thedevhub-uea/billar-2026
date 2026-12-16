import { wrappedCue } from './wrap.ts';
import * as T from 'three';
import { mesh, surface, type Materials } from './model.ts';
import { geometry, cueSpeed, type Shot } from '../sim/cue.ts';
import type { World } from '../sim/world.ts';
import type { Globals } from './uniforms.ts';
const up = new T.Vector3(0, 1, 0);
export class Stick extends T.Group {
  pad: T.Mesh;
  dust: T.MeshStandardMaterial;
  constructor(m: Materials, worn = false) {
    super();
    const tube = (a: number, b: number, r: number, s: number, mat: T.Material) => {
      const o = mesh(this, new T.CylinderGeometry(s, r, b - a, 72), mat, 0, (a + b) * 0.5);
      return o;
    };
    this.dust = surface(0x608aba, 0.99, 0.02, m.leather, 0.00039);
    this.pad = mesh(this, new T.SphereGeometry(0.0062, 64, 32), this.dust, 0, 0.002, 0);
    this.pad.scale.y = 0.35;
    tube(0.0015, 0.005, 0.0062, 0.00628, m.hide);
    tube(0.0011, 0.00186, 0.00622, 0.00623, this.dust);
    if (worn) {
      wrappedCue(this, m);
      return;
    }
    tube(0.005, 0.021, 0.00628, 0.0064, m.pearl);
    tube(0.021, 0.022, 0.00642, 0.00642, m.black);
    tube(0.022, 0.76, 0.0064, 0.0106, m.ash);
    tube(0.76, 0.782, 0.0107, 0.0107, m.brass);
    tube(0.782, 1.052, 0.0107, 0.014, m.walnut);
    tube(1.052, 1.37, 0.014, 0.015, m.hide);
    tube(1.37, 1.449, 0.015, 0.0155, m.oak);
    for (const x of [0.784, 0.802, 1.047, 1.373, 1.442]) {
      const r = x < 1 ? 0.011 : x < 1.356 ? 0.0141 : 0.01557;
      tube(x, x + 0.003, r, r, m.brass);
    }
    tube(1.449, 1.47, 0.0156, 0.0145, m.black);
  }
  sync(w: World, params: Shot, g: Globals) {
    const stroke = w.stroke,
      s = stroke?.params ?? params,
      { axis, r } = geometry(s);
    const delta = stroke ? stroke.elapsed - stroke.hit : -1;
    this.visible = !!stroke || w.canShoot();
    g.cueOn.value = +this.visible;
    const contact = stroke ? stroke.contact : w.balls[0]!.p.clone().add(r);
    let gap = 0.022;
    if (stroke) {
      const elapsed = stroke.elapsed;
      if (elapsed < 0.12) gap = 0.022 + 0.113 * (0.5 - 0.5 * Math.cos((Math.PI * elapsed) / 0.12));
      else if (delta <= 0) {
        const progress = (elapsed - 0.12) / (stroke.hit - 0.12);
        gap = 0.135 * (1 - progress * progress);
      } else
        gap =
          -Math.min(0.043, cueSpeed(s) * 0.009) * (1 - Math.exp(-delta / 0.009)) +
          0.34 * (delta / 0.36) ** 2;
    }
    this.position.copy(contact).addScaledVector(axis, -gap);
    const wobble = delta > 0 ? Math.sin(delta * 398) * 0.004 * s.power * Math.exp(-32 * delta) : 0;
    g.tip.value.copy(this.position);
    g.shaft.value.copy(axis).negate().addScaledVector(up, wobble).normalize();
    this.quaternion.setFromUnitVectors(up, g.shaft.value);
    this.pad.scale.y = 0.35 - (delta > 0 ? 0.13 * Math.exp(-delta * 760) : 0);
    this.dust.color.set(0x5c4235).lerp(new T.Color(0x4995c0), s.chalk);
  }
}
