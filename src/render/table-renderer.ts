/**
 * TableRenderer: the table (felt, cushions, pockets, rails, diamonds, lamp) and the 16 balls.
 *
 * It owns Three.js objects only. Every frame `update()` copies the positions of a
 * `TableFrame` onto the meshes; it never writes to the game or physics state.
 * The geometry of the playing area comes from physics (`TableGeometry`), the look from
 * table-theme.ts and the level of detail from the quality preset.
 */
import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  type Camera,
  type Material,
  type Object3D,
  type Scene,
} from 'three';
import type { BallId, TableGeometry } from '@shared';
import { BallLabels, type LabelSizing } from './ball-labels';
import { BallSync } from './ball-sync';
import { createBallTextures, createCanvas, type BallTextureSource } from './ball-textures';
import type { DeepReadonly, TableFrame } from './contracts';
import { disposeObject } from './dispose';
import type { QualitySettings } from './quality';
import { TABLE_SIZES, TABLE_THEME } from './table-theme';

/** Camera layer for things only drawn in 3D (the lamp would block the top view). */
export const LAYER_3D_ONLY = 1;

const BALL_IDS: readonly BallId[] = Array.from({ length: 16 }, (_, i) => i);

export type BallTextureFactory = (size: number) => BallTextureSource;

export class TableRenderer {
  readonly root = new Group();
  private readonly tableGroup = new Group();
  private readonly ballGroup = new Group();
  private readonly labelGroup = new Group();
  private readonly lights = new Group();
  private readonly spot: SpotLight;
  private readonly lamp: Group;
  private sync: BallSync | null = null;
  private labels: BallLabels | null = null;
  private textures: BallTextureSource;
  private tableKey = '';
  /** Geometry the table was built from, kept to rebuild it when the quality changes. */
  private lastTable: DeepReadonly<TableGeometry> | null = null;
  private radius = 0.028575;
  private labelsVisible = true;

  constructor(
    scene: Scene,
    private quality: QualitySettings,
    private readonly textureFactory: BallTextureFactory = (size) => createBallTextures({ size }),
  ) {
    this.root.name = 'table-renderer';
    this.root.add(this.tableGroup, this.ballGroup, this.labelGroup, this.lights);
    scene.add(this.root);
    this.textures = textureFactory(quality.ballTextureSize);

    this.lights.add(new HemisphereLight(TABLE_THEME.hemiSky, TABLE_THEME.hemiGround, 0.9));
    this.lights.add(new AmbientLight('#ffffff', 0.15));
    this.spot = new SpotLight(TABLE_THEME.lamp, 2.6, 0, 0.75, 0.55, 0);
    this.spot.position.set(0, TABLE_SIZES.lampHeight, 0);
    this.spot.target.position.set(0, 0, 0);
    this.spot.shadow.camera.near = 0.5;
    this.spot.shadow.camera.far = 3;
    this.spot.shadow.bias = -0.0004;
    this.lights.add(this.spot, this.spot.target);
    this.lamp = buildLamp();
    this.lights.add(this.lamp);
  }

  get ballRadius(): number {
    return this.radius;
  }

  /** Builds (or rebuilds) the table when its geometry changes. Cheap to call every frame. */
  ensureTable(table: DeepReadonly<TableGeometry>): void {
    const key = JSON.stringify([table.width, table.height, table.ballRadius, table.pockets]);
    if (key === this.tableKey) return;
    this.tableKey = key;
    this.lastTable = table;
    this.radius = table.ballRadius;
    this.clearTable();
    buildTable(this.tableGroup, table, this.quality);
    this.buildBalls();
    this.applyShadows();
  }

  update(frame: TableFrame, camera: Camera, sizing: LabelSizing, dt: number): void {
    this.ensureTable(frame.table);
    this.sync?.apply(frame, dt);
    this.labels?.update(frame, camera, sizing);
    // The lamp is only drawn in 3D, and fades out of the way when the camera is high.
    this.lamp.visible = !sizing.is2D && camera.position.y < TABLE_SIZES.lampHeight - 0.35;
  }

  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;
    this.labels?.setVisible(visible);
  }

  /** Applies a new quality preset (rebuilds balls and table materials). */
  applyQuality(quality: QualitySettings): void {
    const textureChanged = quality.ballTextureSize !== this.quality.ballTextureSize;
    this.quality = quality;
    if (textureChanged) {
      this.textures.dispose();
      this.textures = this.textureFactory(quality.ballTextureSize);
    }
    const table = this.lastTable;
    this.tableKey = '';
    if (table) this.ensureTable(table);
    this.applyShadows();
  }

  /** Position of a ball mesh (for cameras and effects). */
  ballObject(id: BallId): Object3D | undefined {
    return this.sync?.object(id);
  }

  dispose(): void {
    this.clearTable();
    this.textures.dispose();
    this.spot.dispose();
    disposeObject(this.lights);
    this.root.removeFromParent();
  }

  // ------------------------------------------------------------------ internals

  private clearTable(): void {
    const keep = new Set(BALL_IDS.map((id) => this.textures.get(id)));
    for (const group of [this.tableGroup, this.ballGroup]) {
      for (const child of [...group.children]) disposeObject(child, { keepTextures: keep });
    }
    this.labels?.dispose();
    this.labels = null;
    this.sync?.clear();
    this.sync = null;
  }

  private buildBalls(): void {
    const r = this.radius;
    const [ws, hs] = this.quality.sphereSegments;
    const sphere = new SphereGeometry(r, ws, hs);
    const blobGeometry = new PlaneGeometry(r * 2.6, r * 2.6).rotateX(-Math.PI / 2);
    const blobMaterial = new MeshBasicMaterial({
      map: blobTexture(),
      transparent: true,
      depthWrite: false,
      color: '#000000',
      opacity: 0.55,
    });
    this.sync = new BallSync(r);
    for (const id of BALL_IDS) {
      const ball = new Mesh(sphere, ballMaterial(this.quality, this.textures, id));
      ball.name = `ball-${id}`;
      ball.castShadow = true;
      ball.visible = false;
      // Same random-looking start orientation for every game, numbers facing up-ish.
      ball.rotation.set(-Math.PI / 2 + id * 0.37, id * 1.3, 0);
      this.ballGroup.add(ball);
      let blob: Mesh | undefined;
      if (this.quality.shadows === 'blob') {
        blob = new Mesh(blobGeometry, blobMaterial);
        blob.position.y = 0.0012;
        blob.renderOrder = 1;
        blob.visible = false;
        this.ballGroup.add(blob);
      }
      this.sync.register(id, ball, blob);
    }
    this.labels = new BallLabels(this.labelGroup, r);
    this.labels.setVisible(this.labelsVisible);
  }

  private applyShadows(): void {
    const real = this.quality.shadows !== 'blob';
    this.spot.castShadow = real;
    this.spot.shadow.radius = this.quality.shadows === 'soft' ? 4 : 1;
    if (real && this.spot.shadow.mapSize.x !== this.quality.shadowMapSize) {
      this.spot.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
      this.spot.shadow.map?.dispose();
      this.spot.shadow.map = null;
    }
  }
}

// -------------------------------------------------------------------- materials

function ballMaterial(quality: QualitySettings, textures: BallTextureSource, id: BallId): Material {
  const map = textures.get(id);
  switch (quality.materials) {
    case 'lambert':
      return new MeshLambertMaterial({ map });
    case 'phong':
      return new MeshPhongMaterial({ map, shininess: 80, specular: new Color('#555555') });
    case 'standard':
      return new MeshStandardMaterial({ map, roughness: 0.14, metalness: 0, envMapIntensity: 0.9 });
  }
}

function surfaceMaterial(
  quality: QualitySettings,
  params: { color?: string; map?: CanvasTexture; roughness?: number },
): Material {
  if (quality.materials === 'standard') {
    return new MeshStandardMaterial({ ...params, roughness: params.roughness ?? 0.8 });
  }
  if (quality.materials === 'phong' && (params.roughness ?? 1) < 0.6) {
    return new MeshPhongMaterial({ ...params, shininess: 30 });
  }
  return new MeshLambertMaterial(params);
}

// -------------------------------------------------------------------- table geometry

function buildTable(
  group: Group,
  table: DeepReadonly<TableGeometry>,
  quality: QualitySettings,
): void {
  const W = table.width;
  const H = table.height;
  const { cushionWidth: cw, cushionHeight: ch, railWidth: rw, bodyDepth } = TABLE_SIZES;

  // Felt: covers the playing area and the area under the cushions.
  const felt = new Mesh(
    new PlaneGeometry(W + 2 * cw, H + 2 * cw).rotateX(-Math.PI / 2),
    surfaceMaterial(quality, {
      map: feltTexture(quality.tier === 'low' ? 256 : 512),
      roughness: 1,
    }),
  );
  felt.name = 'felt';
  felt.receiveShadow = true;
  group.add(felt);

  // Body under the felt so the table has sides in 3D.
  const body = new Mesh(
    new BoxGeometry(W + 2 * cw, bodyDepth, H + 2 * cw),
    surfaceMaterial(quality, { color: TABLE_THEME.frame, roughness: 0.7 }),
  );
  body.position.y = -bodyDepth / 2 - 0.0005;
  group.add(body);

  // Pockets: black hole and a gold rim on the felt (cushions and rails cover the rest).
  const pocketMaterial = new MeshBasicMaterial({ color: TABLE_THEME.pocket });
  const rimMaterial = new MeshBasicMaterial({ color: TABLE_THEME.pocketRim });
  for (const pocket of table.pockets) {
    const hole = new Mesh(
      new CircleGeometry(pocket.radius * 1.04, 40).rotateX(-Math.PI / 2),
      pocketMaterial,
    );
    hole.position.set(pocket.center.x, 0.0008, pocket.center.z);
    const rim = new Mesh(
      new RingGeometry(pocket.radius * 1.04, pocket.radius * 1.16, 40).rotateX(-Math.PI / 2),
      rimMaterial,
    );
    rim.position.set(pocket.center.x, 0.0009, pocket.center.z);
    group.add(hole, rim);
  }

  // Cushions (with jaws cut at each pocket) and a glowing strip along their nose.
  const cushionMaterial = surfaceMaterial(quality, { color: TABLE_THEME.cushion, roughness: 1 });
  const neonMaterial = new MeshBasicMaterial({ color: TABLE_THEME.neon });
  for (const segment of cushionSegments(table, cw)) {
    const cushion = new Mesh(prism(segment.outline, 0, ch), cushionMaterial);
    cushion.castShadow = quality.shadows !== 'blob';
    cushion.receiveShadow = true;
    group.add(cushion);
    const [a, b] = segment.nose;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const neon = new Mesh(new BoxGeometry(length, 0.003, 0.005), neonMaterial);
    neon.position.set(
      (a.x + b.x) / 2 + segment.outward.x * 0.004,
      ch + 0.0015,
      (a.z + b.z) / 2 + segment.outward.z * 0.004,
    );
    neon.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    group.add(neon);
  }

  // Rails: four boxes around the cushions.
  const railMaterial = surfaceMaterial(quality, { color: TABLE_THEME.rail, roughness: 0.45 });
  const railHeight = ch + bodyDepth;
  const outerW = W + 2 * cw + 2 * rw;
  const innerH = H + 2 * cw;
  const longRail = new BoxGeometry(outerW, railHeight, rw);
  const shortRail = new BoxGeometry(rw, railHeight, innerH);
  for (const side of [-1, 1]) {
    const long = new Mesh(longRail, railMaterial);
    long.position.set(0, ch - railHeight / 2, side * (H / 2 + cw + rw / 2));
    const short = new Mesh(shortRail, railMaterial);
    short.position.set(side * (W / 2 + cw + rw / 2), ch - railHeight / 2, 0);
    for (const rail of [long, short]) {
      rail.receiveShadow = true;
      group.add(rail);
    }
  }
  for (const filler of cornerFillers(table, cw)) {
    group.add(new Mesh(prism(filler, 0, ch), railMaterial));
  }

  // Diamonds on the rails: every 1/8 of the long side and 1/4 of the short side.
  const diamonds = diamondPositions(W, H, cw + rw / 2);
  const diamondMesh = new InstancedMesh(
    new PlaneGeometry(0.014, 0.014).rotateX(-Math.PI / 2).rotateY(Math.PI / 4),
    new MeshBasicMaterial({ color: TABLE_THEME.diamond }),
    diamonds.length,
  );
  const m = new Matrix4();
  diamonds.forEach((p, i) => diamondMesh.setMatrixAt(i, m.makeTranslation(p.x, ch + 0.0012, p.z)));
  group.add(diamondMesh);
}

interface CushionSegment {
  outline: { x: number; z: number }[];
  nose: [{ x: number; z: number }, { x: number; z: number }];
  outward: { x: number; z: number };
}

/**
 * Splits the four cushions where the pockets are. Each piece is a quad in plan view
 * whose ends point into the pocket (the "jaws").
 */
export function cushionSegments(table: DeepReadonly<TableGeometry>, cw: number): CushionSegment[] {
  const W = table.width;
  const H = table.height;
  const sides = [
    { origin: { x: 0, z: -H / 2 }, along: { x: 1, z: 0 }, out: { x: 0, z: -1 }, half: W / 2 },
    { origin: { x: 0, z: H / 2 }, along: { x: 1, z: 0 }, out: { x: 0, z: 1 }, half: W / 2 },
    { origin: { x: -W / 2, z: 0 }, along: { x: 0, z: 1 }, out: { x: -1, z: 0 }, half: H / 2 },
    { origin: { x: W / 2, z: 0 }, along: { x: 0, z: 1 }, out: { x: 1, z: 0 }, half: H / 2 },
  ];
  const segments: CushionSegment[] = [];
  for (const side of sides) {
    // Cuts along this side: [centre - halfNose, centre + halfNose] at the nose, same at the back.
    const cuts: { c: number; nose: number; back: number }[] = [];
    for (const p of table.pockets) {
      const rx = p.center.x - side.origin.x;
      const rz = p.center.z - side.origin.z;
      const along = rx * side.along.x + rz * side.along.z;
      const out = rx * side.out.x + rz * side.out.z;
      if (Math.abs(along) > side.half + p.radius || out < -p.radius || out > cw + p.radius)
        continue;
      const nose = Math.sqrt(Math.max(0, p.radius ** 2 - out ** 2));
      const back = Math.sqrt(Math.max(0, p.radius ** 2 - (cw - out) ** 2));
      if (nose > 0) cuts.push({ c: along, nose, back: Math.max(back, nose * 0.3) });
    }
    cuts.sort((a, b) => a.c - b.c);
    let startNose = -side.half;
    let startBack = -side.half - cw;
    const pieces: [number, number, number, number][] = [];
    for (const cut of cuts) {
      pieces.push([startNose, cut.c - cut.nose, startBack, cut.c - cut.back]);
      startNose = cut.c + cut.nose;
      startBack = cut.c + cut.back;
    }
    pieces.push([startNose, side.half, startBack, side.half + cw]);
    for (const [n0, n1, b0, b1] of pieces) {
      if (n1 - n0 < 0.01) continue;
      const at = (s: number, o: number) => ({
        x: side.origin.x + side.along.x * s + side.out.x * o,
        z: side.origin.z + side.along.z * s + side.out.z * o,
      });
      segments.push({
        outline: [at(n0, 0), at(n1, 0), at(b1, cw), at(b0, cw)],
        nose: [at(n0, 0), at(n1, 0)],
        outward: side.out,
      });
    }
  }
  return segments;
}

/** Small rail-coloured pieces that close the cushion area behind each corner pocket. */
function cornerFillers(
  table: DeepReadonly<TableGeometry>,
  cw: number,
): { x: number; z: number }[][] {
  const fillers: { x: number; z: number }[][] = [];
  const W = table.width;
  const H = table.height;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = { x: sx * (W / 2 + cw), z: sz * (H / 2 + cw) };
      const pocket = table.pockets.find(
        (p) => Math.abs(p.center.x - sx * (W / 2)) < cw && Math.abs(p.center.z - sz * (H / 2)) < cw,
      );
      if (!pocket) continue;
      const r = pocket.radius * 1.04;
      const lx = corner.x - pocket.center.x;
      const lz = corner.z - pocket.center.z;
      if (Math.hypot(lx, lz) <= r || Math.abs(lx) >= r || Math.abs(lz) >= r) continue;
      // Arc from where the circle crosses z = corner.z to where it crosses x = corner.x.
      const a0 = Math.atan2(lz, sx * Math.sqrt(r * r - lz * lz));
      const a1 = Math.atan2(sz * Math.sqrt(r * r - lx * lx), lx);
      const points = [corner];
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const a = a0 + ((a1 - a0) * i) / steps;
        points.push({ x: pocket.center.x + r * Math.cos(a), z: pocket.center.z + r * Math.sin(a) });
      }
      fillers.push(points);
    }
  }
  return fillers;
}

export function diamondPositions(W: number, H: number, offset: number): { x: number; z: number }[] {
  const points: { x: number; z: number }[] = [];
  for (const k of [-3, -2, -1, 1, 2, 3]) {
    for (const s of [-1, 1]) points.push({ x: (k * W) / 8, z: s * (H / 2 + offset) });
  }
  for (const k of [-1, 0, 1]) {
    for (const s of [-1, 1]) points.push({ x: s * (W / 2 + offset), z: (k * H) / 4 });
  }
  return points;
}

/** Vertical prism over a convex or simple polygon (plan view), with flat normals. */
function prism(outline: { x: number; z: number }[], y0: number, y1: number): BufferGeometry {
  const positions: number[] = [];
  const n = outline.length;
  // Orientation: make the polygon counter-clockwise seen from above (+y).
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = outline[i]!;
    const b = outline[(i + 1) % n]!;
    area += a.x * b.z - b.x * a.z;
  }
  const pts = area > 0 ? [...outline].reverse() : outline;
  const p0 = pts[0]!;
  for (let i = 1; i < n - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    positions.push(p0.x, y1, p0.z, a.x, y1, a.z, b.x, y1, b.z);
  }
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    positions.push(a.x, y0, a.z, b.x, y0, b.z, b.x, y1, b.z);
    positions.push(a.x, y0, a.z, b.x, y1, b.z, a.x, y1, a.z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// -------------------------------------------------------------------- textures and lamp

function feltTexture(size: number): CanvasTexture {
  const canvas = createCanvas(size * 2, size);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const w = canvas.width;
    const h = canvas.height;
    const gradient = ctx.createRadialGradient(w / 2, h / 2, h * 0.15, w / 2, h / 2, w * 0.62);
    gradient.addColorStop(0, TABLE_THEME.feltCenter);
    gradient.addColorStop(1, TABLE_THEME.feltEdge);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    // Fine cloth grain, deterministic so every machine sees the same felt.
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < w * h * 0.08; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(rand() * w, rand() * h, 1, 1);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function blobTexture(): CanvasTexture {
  const canvas = createCanvas(64, 64);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  // Used as alpha through the colour: white = opaque, black material colour on top.
  const texture = new CanvasTexture(canvas);
  return texture;
}

function buildLamp(): Group {
  const lamp = new Group();
  lamp.name = 'lamp';
  const shade = new Mesh(
    new BoxGeometry(1.1, 0.07, 0.26),
    new MeshLambertMaterial({ color: TABLE_THEME.rail }),
  );
  const glow = new Mesh(
    new PlaneGeometry(1.0, 0.2).rotateX(Math.PI / 2),
    new MeshBasicMaterial({ color: TABLE_THEME.lamp, side: DoubleSide }),
  );
  glow.position.y = -0.036;
  lamp.add(shade, glow);
  lamp.position.y = TABLE_SIZES.lampHeight;
  lamp.traverse((node) => node.layers.set(LAYER_3D_ONLY));
  return lamp;
}
