import * as T from 'three';
import { textileConfig as s } from '../fiber-settings.ts';
import type { World } from '../sim/world.ts';
import type { Globals } from './uniforms.ts';
import { Coverage } from './coverage.ts';
import { ribbonMaterial } from './fiber-material.ts';

function ribbon(segments: number) {
  const geo = new T.InstancedBufferGeometry();
  const points = [],
    indices = [];
  for (let i = 0; i <= segments; i++) {
    points.push(-1, i / segments, 0, 1, i / segments, 0);
    const k = 2 * i;
    if (i < segments) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.instanceCount = 0;
  return geo;
}
function buffer(rows: number) {
  const tex = new T.DataTexture(
    new Float32Array(512 * rows * 4),
    512,
    rows,
    T.RGBAFormat,
    T.FloatType,
  );
  tex.needsUpdate = true;
  return tex;
}

export class Fibers extends T.Group {
  plan: Coverage;
  get stats() {
    return this.plan.stats;
  }
  // Public count retained for the original diagnostic and capture tools.
  geometry = { instanceCount: 0 };
  descriptors = buffer(1);
  starts = new Uint32Array(24);
  batches: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>[] = [];
  material: T.ShaderMaterial;
  segments = 0;
  cursor = 0;
  budget = 0;
  tuning = 1;
  get bytes() {
    return (
      this.descriptors.image.data!.byteLength +
      201 * 101 * 16 +
      this.batches.length * (24 * (this.segments + 1) + 12 * this.segments)
    );
  }
  constructor(g: Globals) {
    super();
    this.plan = new Coverage(g);
    this.material = ribbonMaterial(g, this.descriptors);
    for (let e = 0; e < 24; e++) {
      const mesh = new T.Mesh(ribbon(s.segments), this.material);
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.renderOrder = 2;
      mesh.onBeforeRender = () => {
        const u = this.material.uniforms;
        u.first!.value = mesh.userData.first;
        u.skip!.value = mesh.userData.skip;
        u.block!.value = 1 << e;
        this.material.uniformsNeedUpdate = true;
      };
      mesh.onAfterRender = () => {
        this.stats.drawn += mesh.geometry.instanceCount;
        this.stats.draws++;
      };
      this.batches.push(mesh);
      this.add(mesh);
    }
    this.segments = s.segments;
  }
  update(w: World, camera: T.PerspectiveCamera, target: T.Vector3, height: number, follow = -1) {
    this.budget = Math.floor((7000000 / (s.segments + 1)) * (s.optimize ? this.tuning : 1));
    this.plan.update(w, camera, target, height, this.budget, follow);
    const start = performance.now();
    const { stats, plan, material } = this;
    this.geometry.instanceCount = stats.submitted;
    this.visible = stats.submitted > 0;
    this.cursor = 0;
    if (!this.visible) {
      if (s.mode === 'Texture Only' && this.descriptors.image.height > 1) {
        this.descriptors.dispose();
        this.material.uniforms.descriptors!.value = this.descriptors = buffer(1);
      }
      return;
    }
    if (this.segments !== s.segments) {
      for (const mesh of this.batches) {
        mesh.geometry.dispose();
        mesh.geometry = ribbon(s.segments);
      }
      this.segments = s.segments;
    }
    const u = material.uniforms;
    u.sizeUm!.value.set(s.length, s.thickness);
    u.fiberQuality!.value.set(
      +s.shadows,
      s.shading,
      s.aa,
      height * 0.5 * camera.projectionMatrix.elements[5],
    );
    u.transitionBand!.value = s.transition * 0.037;
    const rows = Math.ceil(plan.sizes.reduce((a, b) => a + b, 0) / 512);
    if (this.descriptors.image.height < rows || this.descriptors.image.height > rows * 4) {
      this.descriptors.dispose();
      this.descriptors = buffer(2 ** Math.ceil(Math.log2(Math.max(1, rows))));
      u.descriptors!.value = this.descriptors;
    }
    if (!plan.reused) {
      plan.pack(this.descriptors.image.data as unknown as Float32Array, this.starts);
      this.descriptors.needsUpdate = true;
    }
    this.chunk();
    stats.uploadMs = performance.now() - start;
  }
  get pending() {
    return this.cursor < this.stats.submitted;
  }
  chunk() {
    let base = 0;
    const end = Math.min(this.cursor + this.budget, this.stats.submitted);
    for (let e = 0; e < 24; e++) {
      const mesh = this.batches[e]!,
        block = 1 << e;
      const n = this.plan.sizes[e]! * block,
        lo = Math.max(0, this.cursor - base),
        hi = Math.min(n, end - base);
      mesh.visible = hi > lo;
      if (mesh.visible) {
        mesh.geometry.instanceCount = hi - lo;
        mesh.userData.first = this.starts[e]! + Math.floor(lo / block);
        mesh.userData.skip = lo % block;
      }
      base += n;
    }
    this.cursor = end;
  }
}
