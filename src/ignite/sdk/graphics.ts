import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Runtime } from './runtime.js';
import type { Particles } from './world.js';
export { T as Three };
export const profiles = {
  minimal: { ratio: 0.65, shadow: 0, environment: false },
  low: { ratio: 0.85, shadow: 512, environment: false },
  medium: { ratio: 1, shadow: 1024, environment: true },
  high: { ratio: 1.5, shadow: 2048, environment: true },
  ultra: { ratio: 2, shadow: 4096, environment: true },
};
export type Quality = keyof typeof profiles;
export const palette = {
  metal: [0xadbfcc, 0.28, 0.93],
  wood: [0xb16c42, 0.68, 0],
  concrete: [0xb2bbbf, 0.9, 0],
  stone: [0x92857a, 0.82, 0],
  brick: [0xb44936, 0.9, 0],
  asphalt: [0x374458, 0.95, 0],
  glass: [0xa0e8ff, 0.1, 0.05],
  resin: [0xf65234, 0.16, 0.12],
  plastic: [0xffba39, 0.36, 0.05],
  rubber: [0x1d2534, 0.96, 0],
  leather: [0x744838, 0.72, 0],
  fabric: [0x275a94, 1, 0],
  water: [0x0b93a5, 0.14, 0.36],
  sand: [0xffdfae, 0.98, 0],
  dirt: [0x844b2a, 0.9, 0],
  grass: [0x57ae74, 0.9, 0],
} as const;
export type Finish = keyof typeof palette;
export function material(name: Finish, options: T.MeshPhysicalMaterialParameters = {}) {
  const [color, roughness, metalness] = palette[name];
  return new T.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    ...(name === 'glass' ? { opacity: 0.42, transparent: true, depthWrite: false, ior: 1.5 } : {}),
    ...(name === 'resin' ? { clearcoat: 1 } : {}),
    ...options,
  });
}

export interface BoxSpec {
  position: [number, number, number];
  size: [number, number, number];
  color: number;
}
export function boxInstances(boxes: readonly BoxSpec[], geometry: T.BoxGeometry) {
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({ roughness: 0.72 }),
    boxes.length,
  );
  const m = new T.Matrix4(),
    c = new T.Color();
  boxes.forEach(({ position, size, color }, i) => {
    mesh.setMatrixAt(i, m.makeScale(...size).setPosition(...position));
    mesh.setColorAt(i, c.setHex(color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}
export class Resolution {
  private average = 0;
  private cooldown = 0;
  constructor(
    public scale = 1,
    readonly fps = 60,
    readonly min = 0.6,
    readonly max = 1,
  ) {
    if (!(fps > 0 && min > 0 && min <= scale && scale <= max && Number.isFinite(max + fps)))
      throw RangeError('Resolution');
  }
  sample(gpuMs: number | undefined, cpuMs: number) {
    if (!gpuMs || gpuMs < 0 || cpuMs < 0 || !Number.isFinite(gpuMs + cpuMs)) return this.scale;
    this.average = this.average ? 0.9 * this.average + 0.1 * gpuMs : gpuMs;
    if (this.cooldown > 0) {
      this.cooldown--;
      return this.scale;
    }
    const target = 1000 / this.fps;
    const direction =
      this.average > target * 1.1 && cpuMs < this.average
        ? -1
        : this.average < target * 0.72
          ? 1
          : 0;
    if (direction) {
      const next = T.MathUtils.clamp(this.scale + direction * 0.05, this.min, this.max);
      if (next !== this.scale) {
        this.scale = next;
        this.cooldown = 45;
      }
    }
    return this.scale;
  }
}
export function disposeTree(root: T.Object3D) {
  releaseTree(root, new Set());
}
function releaseTree(root: T.Object3D, resources: Set<{ dispose(): void }>, detach = true) {
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) resources.add(o);
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      resources.add(o.geometry);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        resources.add(m);
        for (const v of Object.values(m)) if (v instanceof T.Texture) resources.add(v);
      }
    }
  });
  if (detach) {
    root.removeFromParent();
    root.clear();
  }
  for (const r of resources) r.dispose();
}

export class Stage extends Runtime {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(54, 1, 0.06, 450);
  readonly sun = new T.DirectionalLight(0xffecc8, 3);
  readonly sky = new T.HemisphereLight(0xfff9f2, 0xa3bdd9, 1.8);
  readonly renderer: T.WebGLRenderer;
  private ratio: number;
  get scaleRatio() {
    return this.ratio;
  }
  private started = false;
  private frame = 0;
  private previous?: number;
  private lost = false;
  private passes = new Map<string, (stage: Stage) => void>();
  private colors = new Map<number, T.MeshStandardMaterial>();
  private cube = new T.BoxGeometry();
  constructor(
    readonly canvas: HTMLCanvasElement,
    options: {
      quality?: Quality;
      ratio?: number;
      shadow?: number;
      environment?: boolean;
      exposure?: number;
    } = {},
  ) {
    super();
    const profile = options.quality ?? 'medium';
    if (
      !Object.hasOwn(profiles, profile) ||
      (options.ratio !== undefined && !(options.ratio > 0 && Number.isFinite(options.ratio))) ||
      (options.shadow !== undefined &&
        !(Number.isSafeInteger(options.shadow) && options.shadow >= 0)) ||
      (options.exposure !== undefined && !Number.isFinite(options.exposure))
    )
      throw RangeError('Invalid graphics options');
    const r = (this.renderer = new T.WebGLRenderer({ canvas, antialias: true }));
    this.defer(() => r.dispose());
    const q = { ...profiles[options.quality ?? 'medium'], ...options };
    this.ratio = Math.min(window.devicePixelRatio || 1, q.ratio);
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = options.exposure ?? 1.08;
    r.shadowMap.enabled = q.shadow > 0;
    r.shadowMap.type = T.PCFShadowMap;
    const light = this.sun;
    light.castShadow = q.shadow > 0;
    light.shadow.normalBias = 0.035;
    light.shadow.bias = -0.0002;
    light.shadow.mapSize.setScalar(Math.min(q.shadow, r.capabilities.maxTextureSize));
    Object.assign(light.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 110 });
    light.shadow.camera.updateProjectionMatrix();
    this.camera.position.set(6, 5, 9);
    this.camera.lookAt(0, 1, 0);
    this.scene.add(light, light.target, this.sky);
    this.scene.background = new T.Color(0x9addf7);
    this.scene.fog = new T.FogExp2(0xbde2ef, 0.012);
    this.day(0.32);
    let studio: T.WebGLRenderTarget | undefined;
    const restoreStudio = () => {
      if (!q.environment) return;
      studio?.dispose();
      const generator = new T.PMREMGenerator(r),
        room = new RoomEnvironment();
      try {
        studio = generator.fromScene(room);
        this.scene.environment = studio.texture;
        this.scene.environmentIntensity = 0.48;
      } finally {
        generator.dispose();
        room.dispose();
      }
    };
    restoreStudio();
    this.defer(() => studio?.dispose());
    const observer = new ResizeObserver(this.resize);
    observer.observe(canvas);
    this.resize();
    const scope = new AbortController(),
      signal = scope.signal;
    document.addEventListener(
      'visibilitychange',
      () => {
        this.previous = undefined;
      },
      { signal },
    );
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        this.lost = true;
        // Drop GPU bindings while their original context is still current.
        // Three reuploads the same CPU buffers and textures after restoration.
        releaseTree(this.scene, new Set([this.cube, ...this.colors.values()]), false);
        if (studio) {
          if (this.scene.environment === studio.texture) this.scene.environment = null;
          studio.dispose();
          studio = undefined;
        }
        light.shadow.dispose();
        light.shadow.map = null;
        light.shadow.needsUpdate = true;
      },
      { signal },
    );
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        restoreStudio();
        this.lost = false;
        this.previous = undefined;
        this.resize();
      },
      { signal },
    );
    this.defer(() => {
      this.stop();
      scope.abort();
      observer.disconnect();
      light.shadow.dispose();
      // Cached boxes may have been detached long before the stage closes.
      releaseTree(this.scene, new Set([this.cube, ...this.colors.values()]));
      this.scene.environment = null;
      this.passes.clear();
      this.colors.clear();
    });
    this.pass('scene', () => r.render(this.scene, this.camera));
    this.on('render', () => {
      for (const pass of this.passes.values()) pass(this);
    });
  }
  /** Replace the scene pass in place. Disposing restores the original pass order. */
  present(draw: (stage: Stage) => void) {
    const previous = this.passes.get('scene');
    if (!previous || this.presenting) throw Error('Scene pass unavailable');
    this.presenting = true;
    this.passes.set('scene', draw);
    return () => {
      if (!this.destroyed && this.passes.get('scene') === draw) {
        this.passes.set('scene', previous);
        this.presenting = false;
      }
    };
  }
  private presenting = false;
  pass(key: string, fn: (stage: Stage) => void, after?: string) {
    if (this.destroyed) throw Error('Stage disposed');
    if (this.passes.has(key) || (after && !this.passes.has(after)))
      throw Error('Invalid pass dependency');
    this.passes.set(key, fn);
    let active = true;
    return () => {
      if (!active) return false;
      active = false;
      return this.passes.delete(key);
    };
  }
  setScale(value: number) {
    if (!(value >= 0.25 && value <= 2)) throw RangeError('Scale');
    this.ratio = value;
    this.resize();
  }
  private resize = () => {
    if (this.destroyed) return;
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setDrawingBufferSize(
      w,
      h,
      Math.min(this.ratio, this.renderer.capabilities.maxTextureSize / Math.max(w, h)),
    );
    // An unsized canvas uses its buffer as its intrinsic CSS size. Prevent
    // ResizeObserver from scaling it again on every notification, while
    // leaving a responsive stylesheet in control when layout is independent.
    const canvas = this.canvas;
    const intrinsicWidth =
      !canvas.style.width && canvas.width !== w && canvas.clientWidth === canvas.width;
    const intrinsicHeight =
      !canvas.style.height && canvas.height !== h && canvas.clientHeight === canvas.height;
    if (intrinsicWidth) canvas.style.width = w + 'px';
    if (intrinsicHeight) canvas.style.height = h + 'px';
  };
  day(phase: number, centre = new T.Vector3()) {
    const angle = phase * 2 * Math.PI,
      h = Math.sin(angle),
      f = T.MathUtils.smoothstep(h, -0.2, 0.35);
    this.sun.position.set(24 * Math.cos(angle), Math.max(3, 36 * h), 18).add(centre);
    this.sun.target.position.copy(centre);
    this.sun.intensity = f * 3.1;
    this.sky.intensity = 0.38 + f * 1.55;
    if (this.scene.background instanceof T.Color) {
      this.scene.background.setHex(0x15224a).lerp(new T.Color(0x94dafa), f);
      this.scene.fog?.color.copy(this.scene.background);
    }
  }
  box(
    at: [number, number, number],
    size: [number, number, number],
    color: number,
    parent: T.Object3D = this.scene,
  ) {
    if (!this.colors.has(color))
      this.colors.set(color, new T.MeshStandardMaterial({ color, roughness: 0.72 }));
    const mesh = new T.Mesh(this.cube, this.colors.get(color)!);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  /** Build one static batch without allocating an Object3D per instance. */
  boxes(parent: T.Object3D, boxes: readonly BoxSpec[]) {
    const mesh = boxInstances(boxes, this.cube);
    parent.add(mesh);
    return () => {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.material.dispose();
    };
  }
  /** Replace direct, static Stage.box children by one colored instance batch. */
  batch(parent: T.Group) {
    const boxes = parent.children.filter(
      (node): node is T.Mesh<T.BoxGeometry, T.MeshStandardMaterial> =>
        node instanceof T.Mesh &&
        node.geometry === this.cube &&
        !node.children.length &&
        node.material instanceof T.MeshStandardMaterial &&
        this.colors.get(node.material.color.getHex()) === node.material,
    );
    const finish = new T.MeshStandardMaterial({ roughness: 0.72 });
    const batch = new T.InstancedMesh(this.cube, finish, boxes.length);
    boxes.forEach((box, i) => {
      box.updateMatrix();
      batch.setMatrixAt(i, box.matrix);
      batch.setColorAt(i, box.material.color);
      box.removeFromParent();
    });
    batch.castShadow = batch.receiveShadow = true;
    parent.add(batch);
    return () => {
      batch.removeFromParent();
      batch.dispose();
      finish.dispose();
    };
  }
  points(pool: Particles, color: number, size = 0.12) {
    const geo = new T.BufferGeometry(),
      positions = new T.BufferAttribute(pool.position, 3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', positions);
    const points = new T.Points(
      geo,
      new T.PointsMaterial({ color, size, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    points.frustumCulled = false;
    this.scene.add(points);
    this.on('late', () => {
      geo.setDrawRange(0, pool.count);
      positions.clearUpdateRanges();
      if (pool.count) {
        positions.addUpdateRange(0, pool.count * 3);
        positions.needsUpdate = true;
      }
    });
    return points;
  }
  private animate = (now: number) => {
    if (!this.started) return;
    if (!this.lost && !document.hidden) {
      const elapsed = this.previous === undefined ? 0 : (now - this.previous) * 0.001;
      this.previous = now;
      try {
        this.advance(elapsed);
      } catch (error) {
        this.stop();
        throw error;
      }
    }
    if (this.started) this.frame = requestAnimationFrame(this.animate);
  };
  start() {
    if (this.destroyed) throw Error('Stage disposed');
    if (!this.started) {
      this.started = true;
      this.previous = undefined;
      this.frame = requestAnimationFrame(this.animate);
    }
  }
  stop() {
    this.started = false;
    cancelAnimationFrame(this.frame);
  }
}

export function grid(cells: number, width: number, finish: T.Material) {
  if (
    !Number.isSafeInteger(cells) ||
    cells < 1 ||
    cells > 1024 ||
    !Number.isFinite(width) ||
    width <= 0
  )
    throw RangeError('Grid dimensions');
  const g = new T.PlaneGeometry(width, width, cells, cells).rotateX(-Math.PI / 2);
  const mesh = new T.Mesh(g, finish);
  mesh.receiveShadow = true;
  const p = g.getAttribute('position');
  return {
    mesh,
    update(height: (x: number, z: number) => number) {
      for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
      p.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    },
  };
}

export class Animator {
  private mixer: T.AnimationMixer;
  private action?: T.AnimationAction;
  constructor(readonly root: T.Object3D) {
    this.mixer = new T.AnimationMixer(root);
  }
  play(clip: T.AnimationClip, fade = 0.2) {
    const next = this.mixer.clipAction(clip);
    if (this.action === next) return;
    this.action?.fadeOut(fade);
    this.action = next.reset().fadeIn(fade).play();
  }
  update(dt: number) {
    this.mixer.update(dt);
  }
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }
}
export { adaptive } from './timing.js';
