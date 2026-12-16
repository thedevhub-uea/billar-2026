import * as T from 'three';
import { config } from '../config.ts';
import { G, random, clamp } from '../sim/table.ts';
import type { World, Impact } from '../sim/world.ts';
import type { Globals } from './uniforms.ts';
const cap = 2000;
type Speck = { p: T.Vector3; v: T.Vector3; last: number; diameter: number; landed: boolean };
export class Dust extends T.Points<T.BufferGeometry, T.ShaderMaterial> {
  drops: Speck[] = [];
  last = 0;
  constructor(
    public w: World,
    public g: Globals,
  ) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(cap * 3), 3));
    geo.setAttribute('size', new T.BufferAttribute(new Float32Array(cap), 1));
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { height: { value: 0 } },
      vertexShader: `
 uniform float height;attribute float size;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(height*projectionMatrix[1][1]*size/(-p.z),.38,11.);}`,
      fragmentShader: `void main(){float a=1.-smoothstep(.15,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.36,.67,.91,.82*a);}`,
    });
    super(geo, mat);
    this.frustumCulled = false;
  }
  reset() {
    this.drops.length = 0;
    this.last = 0;
    this.g.imprint.value.set(0, 3, 0);
  }
  hit(e: Impact) {
    if (e.kind === 'cue') {
      const b = this.w.balls[0]!;
      this.g.imprint.value.copy(e.p).sub(b.p).normalize().applyQuaternion(b.q.clone().invert());
      this.puff(e.p, e.impulse, e.direction);
    }
    if (e.kind === 'rail' && e.impulse > 0.45) this.puff(e.p, e.impulse * 0.082);
  }
  puff(p: T.Vector3, force: number, axis?: T.Vector3) {
    const dir = axis?.clone().normalize() ?? new T.Vector3(1, 0, 0);
    const side = dir
      .clone()
      .cross(new T.Vector3(0, 1, 0))
      .normalize();
    const normal = side.clone().cross(dir);
    const rng = random(Math.floor(this.w.time * 1000) + 5);
    for (let i = 0; i < config.particles * clamp(force, 0, 1.6); i++) {
      if (this.drops.length >= cap) this.drops.shift();
      const angle = rng() * Math.PI * 2;
      const outward = side
        .clone()
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(normal, Math.sin(angle));
      const origin = p.clone().addScaledVector(outward, axis ? 0.0058 + 0.0006 * rng() : 0);
      const speed = (0.1 + 0.91 * rng() ** 2) * (0.31 + force);
      const v = outward.multiplyScalar(speed).addScaledVector(dir, (rng() - 0.38) * force * 0.92);
      this.drops.push({
        p: origin,
        v,
        last: this.w.time,
        diameter: 0.00003 + rng() ** 2 * 0.000185,
        landed: false,
      });
    }
  }
  update(height = innerHeight * config.scale) {
    if (this.last > this.w.time) this.reset();
    if (!this.drops.length) {
      this.geometry.setDrawRange(0, 0);
      return;
    }
    this.last = this.w.time;
    this.material.uniforms.height!.value = height * 0.5;
    let i = 0;
    for (const d of this.drops) {
      if (!d.landed) {
        const dt = Math.max(0, this.w.time - d.last);
        d.last = this.w.time;
        // Closed-form integration of gravity and linear drag.
        const decay = Math.exp(-dt * 5),
          travel = (1 - decay) / 5;
        d.p.addScaledVector(d.v, travel);
        d.p.y -= (G * (dt - travel)) / 5;
        d.v.multiplyScalar(decay);
        d.v.y -= G * travel;
        if (d.p.y < 0.00013) {
          d.p.y = 0.00013;
          d.landed = true;
        }
      }
      this.geometry.attributes.position!.setXYZ(i, d.p.x, d.p.y, d.p.z);
      this.geometry.attributes.size!.setX(i++, d.diameter);
    }
    this.geometry.setDrawRange(0, i);
    for (const name of ['position', 'size']) {
      const attr = this.geometry.getAttribute(name) as T.BufferAttribute;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, i * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
