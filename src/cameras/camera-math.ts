/** Pure camera maths (no Three.js): framing, cinematic close-ups and pixel sizes. Top view only. */
import type { Vec2 } from '@shared';
import { clamp, lerp } from '../render/math';

export interface OrthoFrustum {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Orthographic frustum that shows the whole table (plus `margin` metres on every side)
 * centred, for a viewport of the given aspect ratio (width / height). Never distorts:
 * the limiting side touches the edge and the other one gets extra room.
 */
export function fitOrthoToTable(
  tableWidth: number,
  tableHeight: number,
  margin: number,
  aspect: number,
): OrthoFrustum {
  const safeAspect = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  let halfW = tableWidth / 2 + margin;
  let halfH = tableHeight / 2 + margin;
  if (halfW / halfH > safeAspect) halfH = halfW / safeAspect;
  else halfW = halfH * safeAspect;
  return { left: -halfW, right: halfW, top: halfH, bottom: -halfH };
}

/** World units covered by one screen pixel with an orthographic camera. */
export function orthoWorldPerPixel(
  frustum: OrthoFrustum,
  zoom: number,
  viewportHeightPx: number,
): number {
  return (frustum.top - frustum.bottom) / zoom / Math.max(1, viewportHeightPx);
}

/** Where the top-view camera looks and how much it is zoomed in (1 = whole table). */
export interface View2D {
  x: number;
  z: number;
  zoom: number;
}

export const FULL_VIEW: Readonly<View2D> = { x: 0, z: 0, zoom: 1 };

/** Zoom of a cinematic close-up: intensity 0 = gentle, 1 = tight. */
export const CINEMATIC_ZOOM = { min: 1.5, max: 2.8 } as const;

/** Room left around the point(s) the cinematic must keep on screen (metres). */
export const CINEMATIC_PADDING = 0.2;

/**
 * Zoom of a close-up. `keepInView` (m) is how far from the focus things must stay
 * visible (e.g. two pockets): the zoom is reduced until they fit. Never below 1.
 */
export function cinematicZoom(intensity: number, keepInView = 0, frustum?: OrthoFrustum): number {
  const wanted = lerp(CINEMATIC_ZOOM.min, CINEMATIC_ZOOM.max, clamp(intensity, 0, 1));
  if (!frustum || keepInView <= 0) return wanted;
  const half = Math.min(frustum.right - frustum.left, frustum.top - frustum.bottom) / 2;
  return Math.max(1, Math.min(wanted, half / (keepInView + CINEMATIC_PADDING)));
}

/** Half sizes of a centred box (the table with its rails). */
export interface Bounds {
  halfW: number;
  halfH: number;
}

/**
 * Keeps the centre of a view with `zoom` so that it shows as little as possible beyond
 * `bounds` (the table and its rails, default: the normal framing). It never shows
 * anything beyond the normal framing `frustum`.
 */
export function clampView(
  centre: Vec2,
  zoom: number,
  frustum: OrthoFrustum,
  bounds?: Bounds,
): Vec2 {
  const z = Math.max(1, zoom);
  const halfW = (frustum.right - frustum.left) / 2;
  const halfH = (frustum.top - frustum.bottom) / 2;
  const limitW = Math.min(bounds?.halfW ?? halfW, halfW);
  const limitH = Math.min(bounds?.halfH ?? halfH, halfH);
  const maxX = Math.max(0, limitW - halfW / z);
  const maxZ = Math.max(0, limitH - halfH / z);
  return { x: clamp(centre.x, -maxX, maxX), z: clamp(centre.z, -maxZ, maxZ) };
}

/** Close-up on `focus` (zoom from `intensity`, or an explicit `zoom`), clamped to the framing. */
export function cinematicView(
  focus: Vec2,
  intensity: number,
  frustum: OrthoFrustum,
  zoom: number = cinematicZoom(intensity),
  bounds?: Bounds,
): View2D {
  return { ...clampView(focus, zoom, frustum, bounds), zoom };
}

/**
 * Blend between the full table (`w` = 0) and a cinematic view (`w` = 1). Zoom and centre
 * are blended together so every in-between view also stays inside the normal framing.
 */
export function blendView(target: View2D, w: number): View2D {
  const t = clamp(w, 0, 1);
  return { x: target.x * t, z: target.z * t, zoom: lerp(1, target.zoom, t) };
}

/**
 * Screen pixel (relative to the canvas top-left) to a point on the table plane.
 * The camera looks straight down with +x to the right and +z down the screen.
 */
export function screenToTable(
  sx: number,
  sy: number,
  widthPx: number,
  heightPx: number,
  frustum: OrthoFrustum,
  view: View2D,
): Vec2 {
  const nx = (sx / Math.max(1, widthPx)) * 2 - 1;
  const ny = 1 - (sy / Math.max(1, heightPx)) * 2;
  const halfW = (frustum.right - frustum.left) / 2 / view.zoom;
  const halfH = (frustum.top - frustum.bottom) / 2 / view.zoom;
  const cx = view.x + (frustum.right + frustum.left) / 2;
  const cz = view.z - (frustum.top + frustum.bottom) / 2;
  return { x: cx + nx * halfW, z: cz - ny * halfH };
}

/** Inverse of `screenToTable`: a table point to canvas pixels. */
export function tableToScreen(
  p: Vec2,
  widthPx: number,
  heightPx: number,
  frustum: OrthoFrustum,
  view: View2D,
): { x: number; y: number } {
  const halfW = (frustum.right - frustum.left) / 2 / view.zoom;
  const halfH = (frustum.top - frustum.bottom) / 2 / view.zoom;
  const cx = view.x + (frustum.right + frustum.left) / 2;
  const cz = view.z - (frustum.top + frustum.bottom) / 2;
  const nx = (p.x - cx) / halfW;
  const ny = -(p.z - cz) / halfH;
  return { x: ((nx + 1) / 2) * widthPx, y: ((1 - ny) / 2) * heightPx };
}
