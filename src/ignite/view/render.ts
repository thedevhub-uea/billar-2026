import { inventory, preferences, defaults, save, type Gear } from '../equipment.ts';
import type { Materials } from './model.ts';
import * as T from 'three';
import type { World } from '../sim/world.ts';
import { R } from '../sim/table.ts';
import { config } from '../config.ts';
import type { Shot } from '../sim/cue.ts';
import { AimLine } from './guide.ts';
import { Rig, TOP_DOWN } from './camera.ts';
import { Post } from './post.ts';
import { globals, sync, type Globals } from './uniforms.ts';
import { materials, studio } from './model.ts';
import { Basket } from './basket.ts';
import type { Stick } from './stick.ts';
import { resin } from './resin.ts';
import { Fibers } from './fibers.ts';
import { ClothUpload } from './cloth-upload';
import { ShadowChanges } from './shadow-changes';
import { TableBursts } from './celebrations';
import { Dust } from './particles.ts';
import { Debug } from './debug.ts';

type Finish = (base: Materials, globals: Globals) => Materials;

export class View {
  scene = new T.Scene();
  rig = new Rig();
  bursts = new TableBursts(this.rig.camera, () => config.particles);
  private fogDensity: number | undefined;
  guide = new AimLine();
  renderer = new T.WebGLRenderer({
    powerPreference: 'high-performance',
    canvas: document.querySelector('canvas')!,
    antialias: false,
  });
  upload = new ClothUpload(this.renderer);
  post: Post;
  mats = materials();
  studio = studio(this.scene, this.renderer, this.mats);
  debug;
  particles;
  g;
  balls;
  fibers;
  bags;
  gear: Gear = { ...defaults };
  private finishes = new Map<Finish, Materials>();
  private wearMaps = new Map<Gear['table'], T.Texture>();
  private tables = new Map<Gear['table'], T.Group>();
  private sticks = new Map<Gear['cue'], Stick>();
  get stick() {
    return this.sticks.get(this.gear.cue)!;
  }
  equip(next: Gear, persist = true) {
    this.post.cancel();
    const debugMode = config.view;
    if (debugMode >= 1 && debugMode <= 3) this.debug.set(0);
    const finish = (factory: Finish) => {
      const cached = this.finishes.get(factory);
      if (cached) return cached;
      const result = factory(this.mats, this.g);
      this.finishes.set(factory, result);
      return result;
    };
    const model = inventory.table[next.table],
      m = finish(model.finish);
    if (!this.tables.has(next.table)) {
      if (model.wear) this.wearMaps.set(next.table, model.wear());
      this.tables.set(next.table, model.create(this.scene, this.g, m));
    }
    for (const [id, group] of this.tables) group.visible = id === next.table;
    this.g.baize.value.fromArray(model.dye);
    this.g.wearTex.value = this.wearMaps.get(next.table) ?? null;
    this.g.vintage.value = Number(!!model.wear);
    for (const bag of this.bags) bag.material = m.cord;
    const cue = inventory.cue[next.cue];
    if (!this.sticks.has(next.cue)) this.sticks.set(next.cue, cue.create(finish(cue.finish)));
    if (this.stick) this.stick.removeFromParent();
    this.gear = { ...next };
    this.scene.add(this.stick);
    if (debugMode >= 1 && debugMode <= 3) this.debug.set(debugMode);
    return !persist || save(this.gear);
  }
  constructor(public world: World) {
    const { scene, renderer: r } = this;
    r.info.autoReset = false;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    const shadows = new ShadowChanges();
    scene.onBeforeRender = () => {
      if (!r.shadowMap.enabled) return;
      r.shadowMap.autoUpdate = false;
      if (!this.studio.sun.shadow.map || shadows.changed(scene, this.studio.sun))
        r.shadowMap.needsUpdate = true;
    };
    this.post = new Post(this.renderer, this.rig, world);
    this.g = globals(world);
    r.debug.onShaderError = (gl, program, vertex, fragment) => {
      const msg =
        gl.getProgramInfoLog(program) ||
        gl.getShaderInfoLog(fragment) ||
        gl.getShaderInfoLog(vertex);
      console.error('Error GLSL', msg);
      const el = document.createElement('div');
      el.id = 'problem';
      el.textContent = 'El navegador no pudo compilar el material. ' + msg;
      document.body.append(el);
    };

    this.balls = world.balls.map(
      (b) => new T.Mesh(new T.SphereGeometry(R, 32, 20), resin(this.g, b.id)),
    );
    this.bags = world.nets.map((net) => new Basket(net, this.mats.cord));
    this.fibers = new Fibers(this.g);
    scene.add(this.guide, ...this.balls, ...this.bags, this.fibers);
    this.particles = new Dust(world, this.g);
    scene.add(this.particles, this.bursts);
    this.debug = new Debug(scene, world);
    this.equip(preferences(), false);
    this.rig.home();
    this.apply();
    addEventListener('resize', this.resize);
    r.domElement.addEventListener('webglcontextrestored', this.restore);
  }
  private resize = () => {
    const wasPortrait = this.rig.camera.aspect < 0.86;
    this.post.resize();
    if (
      wasPortrait !== this.rig.camera.aspect < 0.86 &&
      this.rig.mode === 0 &&
      this.rig.radius > 2.9
    )
      this.rig.home();
  };
  private disposed = false;
  private restore = () => {
    this.post.cancel();
    this.studio.restore();
    this.renderer.shadowMap.needsUpdate = true;
    this.g.nap.value.clearUpdateRanges();
    this.g.nap.value.needsUpdate = true;
    this.post.resize();
  };
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.restore);
    this.debug.set(0);
    const resources = new Set<{ dispose(): void }>([
      this.debug.normal,
      this.debug.wire,
      this.post.blend,
      this.studio.env,
      this.studio.sun.shadow,
      ...this.wearMaps.values(),
    ]);
    for (const u of Object.values(this.g)) if (u.value instanceof T.Texture) resources.add(u.value);
    resources.add(this.fibers.descriptors);
    const collect = (o: T.Object3D) => {
      if (!(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points)) return;
      resources.add(o.geometry);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        resources.add(m);
        for (const v of Object.values(m)) if (v instanceof T.Texture) resources.add(v);
      }
    };
    this.bursts.dispose();
    this.scene.traverse(collect);
    for (const stick of this.sticks.values()) stick.traverse(collect);
    for (const resource of resources) resource.dispose();
    removeEventListener('resize', this.resize);
    this.world.onImpact = undefined;
    this.post.cancel();
    this.post.target.dispose();
    this.post.quad.geometry.dispose();
    this.post.quad.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
  apply() {
    const { sun } = this.studio;
    const resolution = Math.min(config.shadow, this.post.maxSize);
    if (sun.shadow.mapSize.x !== resolution) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.setScalar(resolution);
    }
    if (this.balls[0]!.geometry.parameters.widthSegments !== config.detail) {
      const geo = new T.SphereGeometry(R, config.detail, Math.round(config.detail * 0.68));
      const old = new Set(this.balls.map((b) => b.geometry));
      for (const b of this.balls) b.geometry = geo;
      for (const geometry of old) geometry.dispose();
    }
    for (const b of this.balls) b.castShadow = true;
    this.post.resize();
    if (resolution !== config.shadow)
      this.post.warnings.push('GPU · sombras limitadas a ' + resolution + ' px.');
  }
  frame(
    shot: Shot,
    dt: number,
    presentation?: {
      camera: () => void;
      body: (b: World['balls'][number]) => World['balls'][number];
    },
  ) {
    if (this.disposed || this.renderer.getContext().isContextLost()) return;
    if (this.post.pending) {
      this.post.render(this.scene, this.fibers);
      return;
    }
    const w = this.world;
    this.renderer.info.reset();
    sync(this.g, w, this.upload);
    this.rig.frame(w, shot, dt);
    presentation?.camera();
    this.studio.cutaway(this.rig.camera.position);
    // The room's haze would veil the table seen from several metres up.
    if (this.scene.fog instanceof T.FogExp2) {
      this.fogDensity ??= this.scene.fog.density;
      this.scene.fog.density = this.rig.mode === TOP_DOWN ? 0 : this.fogDensity;
    }
    this.bags.forEach((b) => b.update());
    this.stick.sync(w, shot, this.g);
    for (const body of w.balls) {
      const b = presentation?.body(body) ?? body;
      const o = this.balls[b.id]!;
      if (b !== body) {
        this.g.centers.value[b.id]!.copy(b.p);
        this.g.orient.value[b.id]!.set(-b.q.x, -b.q.y, -b.q.z, b.q.w);
      }
      o.visible = b.active;
      o.position.copy(b.p);
      o.quaternion.copy(b.q);
    }
    this.guide.update(w, shot);
    this.scene.environmentIntensity = config.studio ? 0.68 : 0;
    this.debug.update();
    this.particles.update(this.post.target.height);
    this.post.render(this.scene, this.fibers);
  }
}
