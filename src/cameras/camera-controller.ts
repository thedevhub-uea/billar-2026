/**
 * CameraController: a single orthographic camera straight above the table (top view, 2D).
 *
 * - Normal framing: the whole table centred, never distorted, with room around it for the
 *   UI. It is refitted whenever the window (or the table) changes size.
 * - Cinematic mode (used by slow motion): a smooth 2D zoom and pan towards a point
 *   (usually a pocket), then a smooth return to exactly the normal framing.
 *
 * It only moves the camera; it never reads or writes the game.
 */
import { OrthographicCamera, type Camera } from 'three';
import type { Vec2 } from '@shared';
import { TABLE_SIZES } from '../render/table-theme';
import { clamp, damp, smoothstep } from '../render/math';
import {
  FULL_VIEW,
  blendView,
  cinematicView,
  cinematicZoom,
  fitOrthoToTable,
  orthoWorldPerPixel,
  screenToTable,
  tableToScreen,
  type OrthoFrustum,
  type View2D,
} from './camera-math';

export interface CinematicShot {
  /** Point to frame (usually the pocket where the decisive ball drops). */
  focus: Vec2;
  /** 0..1: 0 = gentle zoom, 1 = tight close-up. */
  intensity: number;
  /** Radius (m) around `focus` that must stay on screen, e.g. when two pockets matter. */
  keepInView?: number;
}

/** Extra room around the table for the UI (metres, on top of the rails). */
const UI_MARGIN = 0.06;
/** Slow push-in while the cinematic lasts ("travelling"). */
const TRAVEL = { extraZoom: 0.12, seconds: 2.5 };
const BLEND_IN = 3.2;
const BLEND_OUT = 2.4;
const FOCUS_FOLLOW = 5;

export class CameraController {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.05, 12);

  private width = 1;
  private height = 1;
  private tableW = 2.24;
  private tableH = 1.12;
  private frustum: OrthoFrustum = { left: -1, right: 1, top: 1, bottom: -1 };

  private cine: CinematicShot | null = null;
  private focus: Vec2 = { x: 0, z: 0 };
  private intensity = 0;
  private keepInView = 0;
  private cineWeight = 0;
  private cineTime = 0;
  private view: View2D = { ...FULL_VIEW };

  constructor() {
    this.camera.up.set(0, 0, -1); // +z points down the screen, +x to the right
    this.camera.position.set(0, 5, 0);
    this.camera.lookAt(0, 0, 0);
  }

  get active(): Camera {
    return this.camera;
  }

  /** Current centre and zoom (for tests and debugging). */
  get currentView(): Readonly<View2D> {
    return this.view;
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
    this.refit();
  }

  /**
   * Starts (or retargets) the cinematic. Calling it again while active moves the focus
   * smoothly instead of jumping.
   */
  beginCinematic(shot: CinematicShot): void {
    if (!this.cine) {
      this.cineTime = 0;
      if (this.cineWeight < 0.01) this.focus = { ...shot.focus };
    }
    this.cine = { focus: { ...shot.focus }, intensity: clamp(shot.intensity, 0, 1) };
    this.intensity = this.cine.intensity;
    this.keepInView = Math.max(0, shot.keepInView ?? 0);
  }

  endCinematic(): void {
    this.cine = null;
  }

  get cinematicActive(): boolean {
    return this.cine !== null || this.cineWeight > 0.001;
  }

  update(dt: number): void {
    this.cineWeight = damp(
      this.cineWeight,
      this.cine ? 1 : 0,
      this.cine ? BLEND_IN : BLEND_OUT,
      dt,
    );
    if (!this.cine && this.cineWeight < 0.001) this.cineWeight = 0;
    if (this.cine) {
      this.cineTime += dt;
      this.focus = {
        x: damp(this.focus.x, this.cine.focus.x, FOCUS_FOLLOW, dt),
        z: damp(this.focus.z, this.cine.focus.z, FOCUS_FOLLOW, dt),
      };
    }
    const travel = 1 + TRAVEL.extraZoom * smoothstep(0, TRAVEL.seconds, this.cineTime);
    const close = cinematicView(
      this.focus,
      this.intensity,
      this.frustum,
      cinematicZoom(this.intensity, this.keepInView, this.frustum) * travel,
      this.tableBounds(),
    );
    this.view = blendView(close, smoothstep(0, 1, this.cineWeight));
    this.camera.position.set(this.view.x, 5, this.view.z);
    this.camera.zoom = this.view.zoom;
    this.camera.updateProjectionMatrix();
  }

  /** World size of one screen pixel (for labels and lines with a constant on-screen size). */
  worldPerPixel(): number {
    return orthoWorldPerPixel(this.frustum, this.camera.zoom, this.height);
  }

  /** Canvas pixel (from its top-left corner) to a point on the table. */
  screenToTable(sx: number, sy: number, widthPx: number, heightPx: number): Vec2 {
    return screenToTable(sx, sy, widthPx, heightPx, this.frustum, this.view);
  }

  /** Point on the table to canvas pixels. */
  tableToScreen(p: Vec2, widthPx: number, heightPx: number): { x: number; y: number } {
    return tableToScreen(p, widthPx, heightPx, this.frustum, this.view);
  }

  /** The table with its rails: what a close-up should stay within. */
  private tableBounds(): { halfW: number; halfH: number } {
    const rim = TABLE_SIZES.cushionWidth + TABLE_SIZES.railWidth;
    return { halfW: this.tableW / 2 + rim, halfH: this.tableH / 2 + rim };
  }

  private refit(): void {
    const margin = TABLE_SIZES.cushionWidth + TABLE_SIZES.railWidth + UI_MARGIN;
    this.frustum = fitOrthoToTable(this.tableW, this.tableH, margin, this.width / this.height);
    Object.assign(this.camera, this.frustum);
    this.camera.updateProjectionMatrix();
  }
}
