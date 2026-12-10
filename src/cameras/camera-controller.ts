/**
 * CameraController: one scene, two cameras.
 *
 * - 2D: orthographic, straight from above, the whole table centred and fitted to the window.
 * - 3D: perspective behind the cue ball. While aiming it stays still (the aim comes from the
 *   mouse ray, so a camera that followed the aim would chase itself); it orbits smoothly to
 *   sit behind the shot line when the player starts charging, and rises to an overview while
 *   the balls move. Q/E or ←/→ orbit, the wheel zooms.
 * - V switches instantly: both cameras are updated every frame, so there is nothing to wait
 *   for, and the game is never touched.
 * - Cinematic mode (slow motion): blends towards a shot of a pocket and back to exactly the
 *   view the player had.
 */
import { OrthographicCamera, PerspectiveCamera, Vector3, type Camera } from 'three';
import type { Vec2 } from '@shared';
import { LAYER_3D_ONLY } from '../render/table-renderer';
import { TABLE_SIZES } from '../render/table-theme';
import { clamp, damp, dampAngle, lerp, smoothstep } from '../render/math';
import {
  chasePose,
  fitOrthoToTable,
  orthoWorldPerPixel,
  perspectiveWorldPerPixel,
  type OrthoFrustum,
} from './camera-math';

export type ViewMode = '2d' | '3d';
export type CameraPhase = 'aiming' | 'charging' | 'moving' | 'idle';

export interface CinematicShot {
  /** Point to look at (usually the pocket where the decisive ball drops). */
  focus: Vec2;
  /** 0..1: 0 = gentle zoom, 1 = full cinematic travelling. */
  intensity: number;
}

const FOV = 50;
const AIM = { distance: 0.95, pitch: 0.4, lookAhead: 0.45 };
const OVERVIEW = { distance: 2.2, pitch: 0.82 };
const ZOOM_LIMITS = [0.45, 2.2] as const;
const ORBIT_SPEED = 1.8; // rad/s with Q/E

const forward = new Vector3();
const delta = new Vector3();

export class CameraController {
  readonly ortho = new OrthographicCamera(-1, 1, 1, -1, 0.05, 12);
  readonly perspective = new PerspectiveCamera(FOV, 1, 0.02, 30);
  mode: ViewMode;
  phase: CameraPhase = 'idle';

  private width = 1;
  private height = 1;
  private tableW = 2.24;
  private tableH = 1.12;
  private frustum: OrthoFrustum = { left: -1, right: 1, top: 1, bottom: -1 };

  // 3D player view (damped state)
  private pivot: Vec2 = { x: 0, z: 0 };
  private yaw = 0;
  private yawTarget = 0;
  private zoom = 1;
  private overview = 0;
  private orbitInput = 0;
  private aimAngle = 0;
  private placed = false;

  // Cinematic blend
  private cine: CinematicShot | null = null;
  private cineWeight = 0;
  private cineTime = 0;

  constructor(initial: ViewMode = '3d') {
    this.mode = initial;
    this.ortho.up.set(0, 0, -1); // +z points down the screen, +x to the right
    this.ortho.position.set(0, 5, 0);
    this.ortho.lookAt(0, 0, 0);
    this.perspective.layers.enable(LAYER_3D_ONLY);
  }

  get active(): Camera {
    return this.mode === '2d' ? this.ortho : this.perspective;
  }

  get is2D(): boolean {
    return this.mode === '2d';
  }

  /** V key. Instant: no transition, nothing paused. */
  toggle(): ViewMode {
    this.mode = this.mode === '2d' ? '3d' : '2d';
    return this.mode;
  }

  setMode(mode: ViewMode): void {
    this.mode = mode;
  }

  setTableSize(width: number, height: number): void {
    if (width === this.tableW && height === this.tableH) return;
    this.tableW = width;
    this.tableH = height;
    this.refit();
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.perspective.aspect = this.width / this.height;
    this.perspective.updateProjectionMatrix();
    this.refit();
  }

  /** Where the cue ball is (the 3D camera orbits around it). */
  setPivot(pivot: Vec2): void {
    this.pivot = { x: pivot.x, z: pivot.z };
    if (!this.placed) this.placed = true;
  }

  /** Direction the player is aiming at (radians, 0 = +x). */
  setAim(angle: number): void {
    this.aimAngle = angle;
    if (this.phase === 'charging') this.yawTarget = angle;
  }

  /** Points the 3D camera along `angle` (e.g. towards the balls at the start of a turn). */
  lookAlong(angle: number): void {
    this.yawTarget = angle;
  }

  setPhase(phase: CameraPhase): void {
    if (phase === this.phase) return;
    this.phase = phase;
    if (phase === 'charging') this.yawTarget = this.aimAngle;
  }

  /** -1, 0 or 1 while Q/E (or the arrows) are held. */
  setOrbitInput(direction: number): void {
    this.orbitInput = clamp(direction, -1, 1);
  }

  /** Mouse wheel: positive = further away. */
  zoomBy(steps: number): void {
    this.zoom = clamp(this.zoom * Math.pow(1.1, steps), ZOOM_LIMITS[0], ZOOM_LIMITS[1]);
  }

  beginCinematic(shot: CinematicShot): void {
    this.cine = { focus: { ...shot.focus }, intensity: clamp(shot.intensity, 0, 1) };
    this.cineTime = 0;
  }

  endCinematic(): void {
    this.cine = null;
  }

  get cinematicActive(): boolean {
    return this.cine !== null || this.cineWeight > 0.001;
  }

  update(dt: number): void {
    // Player view (3D)
    if (this.phase !== 'charging' && this.orbitInput !== 0) {
      this.yawTarget += this.orbitInput * ORBIT_SPEED * dt;
    }
    this.yaw = dampAngle(this.yaw, this.yawTarget, this.phase === 'charging' ? 6 : 9, dt);
    this.overview = damp(this.overview, this.phase === 'moving' ? 1 : 0, 3, dt);

    // Cinematic blend weight
    this.cineWeight = damp(this.cineWeight, this.cine ? 1 : 0, this.cine ? 3.2 : 2.4, dt);
    if (this.cineWeight < 0.001 && !this.cine) this.cineWeight = 0;
    if (this.cine) this.cineTime += dt;
    const w = smoothstep(0, 1, this.cineWeight);

    this.updatePerspective(w);
    this.updateOrtho(w);
  }

  /** World size of one screen pixel at `position` with `camera` (for constant-size labels). */
  worldPerPixel(position: Vector3, camera: Camera): number {
    if (camera === this.ortho) {
      return orthoWorldPerPixel(this.frustum, this.ortho.zoom, this.height);
    }
    camera.getWorldDirection(forward);
    const depth = delta.copy(position).sub(camera.position).dot(forward);
    return perspectiveWorldPerPixel(this.perspective.fov, depth, this.height);
  }

  // ------------------------------------------------------------------ internals

  private refit(): void {
    const margin = TABLE_SIZES.cushionWidth + TABLE_SIZES.railWidth + 0.06;
    this.frustum = fitOrthoToTable(this.tableW, this.tableH, margin, this.width / this.height);
    Object.assign(this.ortho, this.frustum);
    this.ortho.updateProjectionMatrix();
  }

  private updatePerspective(w: number): void {
    const t = this.overview;
    const centre = { x: lerp(this.pivot.x, 0, t * 0.85), z: lerp(this.pivot.z, 0, t * 0.85) };
    const distance = lerp(AIM.distance * this.zoom, OVERVIEW.distance, t);
    const pitch = lerp(AIM.pitch, OVERVIEW.pitch, t);
    const pose = chasePose(centre, this.yaw, distance, pitch, AIM.lookAhead * (1 - t));
    let px = pose.position.x;
    let py = pose.position.y;
    let pz = pose.position.z;
    let tx = pose.target.x;
    let ty = pose.target.y;
    let tz = pose.target.z;

    if (w > 0 && this.cine) {
      const c = this.cinePose(this.cine);
      px = lerp(px, c.position.x, w);
      py = lerp(py, c.position.y, w);
      pz = lerp(pz, c.position.z, w);
      tx = lerp(tx, c.target.x, w);
      ty = lerp(ty, c.target.y, w);
      tz = lerp(tz, c.target.z, w);
    } else if (w > 0) {
      // Leaving the cinematic: the last cine pose is kept in `lastCine`.
      const c = this.lastCine;
      if (c) {
        px = lerp(px, c.position.x, w);
        py = lerp(py, c.position.y, w);
        pz = lerp(pz, c.position.z, w);
        tx = lerp(tx, c.target.x, w);
        ty = lerp(ty, c.target.y, w);
        tz = lerp(tz, c.target.z, w);
      }
    }
    this.perspective.position.set(px, py, pz);
    this.perspective.lookAt(tx, ty, tz);
  }

  private lastCine: ReturnType<CameraController['cinePose']> | null = null;

  /**
   * Low shot from the table side of the pocket, slowly moving in (travelling).
   * Intensity 0 is a soft zoom from higher up; 1 is low and close.
   */
  private cinePose(shot: CinematicShot) {
    const f = shot.focus;
    const fromCentre = Math.atan2(f.z, f.x);
    const travel = smoothstep(0, 2.5, this.cineTime);
    const distance = lerp(1.1, 0.55, shot.intensity) - 0.12 * travel;
    const pitch = lerp(0.75, 0.32, shot.intensity);
    const sideways = 0.35 * shot.intensity * (travel - 0.5);
    const pose = chasePose(f, fromCentre + sideways, distance, pitch, -0.05);
    this.lastCine = pose;
    return pose;
  }

  private updateOrtho(w: number): void {
    const focus = this.cine?.focus ?? this.lastOrthoFocus;
    if (this.cine) this.lastOrthoFocus = { ...this.cine.focus };
    const intensity = this.cine?.intensity ?? this.lastOrthoIntensity;
    if (this.cine) this.lastOrthoIntensity = this.cine.intensity;
    const zoomIn = 1 + w * lerp(0.7, 1.6, intensity);
    const k = w * 0.75;
    this.ortho.position.set(focus.x * k, 5, focus.z * k);
    this.ortho.zoom = zoomIn;
    this.ortho.updateProjectionMatrix();
  }

  private lastOrthoFocus: Vec2 = { x: 0, z: 0 };
  private lastOrthoIntensity = 0;
}
