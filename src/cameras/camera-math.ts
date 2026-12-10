/** Pure camera maths (no Three.js): framing, chase pose and pixel sizes. */
import type { Vec2 } from '@shared';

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

/** World units covered by one screen pixel at `depth` metres in front of a perspective camera. */
export function perspectiveWorldPerPixel(
  fovDeg: number,
  depth: number,
  viewportHeightPx: number,
): number {
  const visibleHeight = 2 * Math.max(depth, 1e-4) * Math.tan((fovDeg * Math.PI) / 360);
  return visibleHeight / Math.max(1, viewportHeightPx);
}

export interface ChasePose {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
}

/**
 * Camera behind a point, looking along `angle` (0 = +x, the same convention as
 * `ShotInput.angle`). `pitch` is how far above the horizon it looks down (radians).
 */
export function chasePose(
  pivot: Vec2,
  angle: number,
  distance: number,
  pitch: number,
  lookAhead: number,
): ChasePose {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const horizontal = distance * Math.cos(pitch);
  return {
    position: {
      x: pivot.x - dx * horizontal,
      y: distance * Math.sin(pitch),
      z: pivot.z - dz * horizontal,
    },
    target: { x: pivot.x + dx * lookAhead, y: 0, z: pivot.z + dz * lookAhead },
  };
}
