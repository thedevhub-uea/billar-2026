/**
 * AimGuide: draws the guide lines on the felt according to the difficulty.
 * The geometry comes from aim-geometry.ts; this file only turns it into meshes.
 * The level (and the preset table) can be changed from outside at any time.
 */
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  type Object3D,
} from 'three';
import type { Vec2 } from '@shared';
import {
  GUIDE_PRESETS,
  planGuide,
  type AimScene,
  type GuideLevel,
  type GuideSegment,
  type GuideStyle,
} from './aim-geometry';
import { TABLE_THEME } from './table-theme';

const COLORS: Record<GuideSegment['kind'], string> = {
  cue: TABLE_THEME.guide,
  object: TABLE_THEME.guideObject,
  cueAfter: TABLE_THEME.guideCue,
};
const LINE_Y = 0.0025;
const MAX_SEGMENTS = 6;

export class AimGuide {
  readonly group = new Group();
  private level: GuideLevel = 'normal';
  private presets: Readonly<Record<GuideLevel, GuideStyle>> = GUIDE_PRESETS;
  private readonly segments: Mesh[] = [];
  private readonly materials: Record<GuideSegment['kind'], MeshBasicMaterial>;
  private readonly segmentGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private readonly ghost: Mesh;
  private readonly ghostRing: Mesh;
  private readonly endMarker: Mesh;

  constructor(parent: Object3D) {
    this.group.name = 'aim-guide';
    this.materials = {
      cue: lineMaterial(COLORS.cue, 0.85),
      object: lineMaterial(COLORS.object, 0.95),
      cueAfter: lineMaterial(COLORS.cueAfter, 0.9),
    };
    for (let i = 0; i < MAX_SEGMENTS; i++) {
      const mesh = new Mesh(this.segmentGeometry, this.materials.cue);
      mesh.renderOrder = 3;
      mesh.visible = false;
      this.segments.push(mesh);
      this.group.add(mesh);
    }
    this.ghost = new Mesh(new SphereGeometry(1, 20, 14), lineMaterial('#ffffff', 0.28));
    this.ghostRing = new Mesh(
      new RingGeometry(0.88, 1, 32).rotateX(-Math.PI / 2),
      lineMaterial('#ffffff', 0.9),
    );
    this.endMarker = new Mesh(
      new RingGeometry(0.5, 1, 20).rotateX(-Math.PI / 2),
      this.materials.cue,
    );
    for (const m of [this.ghost, this.ghostRing, this.endMarker]) {
      m.renderOrder = 3;
      m.visible = false;
      this.group.add(m);
    }
    parent.add(this.group);
  }

  setLevel(level: GuideLevel): void {
    this.level = level;
  }

  get currentLevel(): GuideLevel {
    return this.level;
  }

  /** Swap the table of styles (e.g. GUIDE_PRESETS_ASSISTED). */
  setPresets(presets: Readonly<Record<GuideLevel, GuideStyle>>): void {
    this.presets = presets;
  }

  hide(): void {
    this.group.visible = false;
  }

  /** `lineWidth` in metres (GameView passes ~3 screen pixels). */
  update(scene: AimScene, angle: number, spin: { x: number; y: number }, lineWidth: number): void {
    const plan = planGuide(scene, angle, spin, this.presets[this.level]);
    this.group.visible = true;
    this.segments.forEach((mesh, i) => {
      const segment = plan.segments[i];
      mesh.visible = !!segment;
      if (segment) this.placeSegment(mesh, segment, lineWidth);
    });
    const r = scene.radius;
    this.ghost.visible = plan.ghost !== null;
    this.ghostRing.visible = plan.ghost !== null;
    if (plan.ghost) {
      this.ghost.position.set(plan.ghost.x, r, plan.ghost.z);
      this.ghost.scale.setScalar(r);
      this.ghostRing.position.set(plan.ghost.x, LINE_Y, plan.ghost.z);
      this.ghostRing.scale.setScalar(r);
    }
    this.endMarker.visible = !plan.ghost && plan.end !== null;
    if (plan.end && !plan.ghost) {
      this.endMarker.position.set(plan.end.x, LINE_Y, plan.end.z);
      this.endMarker.scale.setScalar(Math.max(lineWidth * 2.2, r * 0.35));
    }
  }

  dispose(): void {
    this.segmentGeometry.dispose();
    for (const m of [this.ghost, this.ghostRing, this.endMarker]) m.geometry.dispose();
    (this.ghost.material as MeshBasicMaterial).dispose();
    (this.ghostRing.material as MeshBasicMaterial).dispose();
    for (const m of Object.values(this.materials)) m.dispose();
    this.group.removeFromParent();
  }

  private placeSegment(mesh: Mesh, segment: GuideSegment, width: number): void {
    const { from, to } = segment;
    const length = dist(from, to);
    mesh.material = this.materials[segment.kind];
    mesh.position.set((from.x + to.x) / 2, LINE_Y, (from.z + to.z) / 2);
    mesh.rotation.set(0, -Math.atan2(to.z - from.z, to.x - from.x), 0);
    mesh.scale.set(Math.max(length, 1e-4), 1, width);
  }
}

function lineMaterial(color: string, opacity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}
