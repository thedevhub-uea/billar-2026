/**
 * Bird's-eye (2D) camera and its shot control: pure maths, no Three.js and no DOM, so it can
 * be unit tested. The Rig (camera.ts) and the pointer input (ui/input.ts) use it.
 */
import { X, Z } from '../sim/table.ts';

/** Long lens so balls near the cushions are seen from above, not from the side. */
export const TOP_DOWN_FOCAL = 85;

/**
 * Half size of the whole table seen from above (playing area, cushions and rails), metres.
 * Measured on both table models; the pockets' baskets stay inside it.
 */
export const TABLE_OUTER = { halfLength: X + 0.22, halfWidth: Z + 0.22 } as const;

/** Screen space kept free for the interface (px): top selector, bottom bar, left toolbar. */
export const TOP_DOWN_INSETS = { x: 72, y: 86 } as const;

export interface TopDownFrame {
  /** Distance from the camera to the table, metres. */
  distance: number;
  /** True when the table is turned so its long side runs up the screen. */
  portrait: boolean;
}

/**
 * Distance at which a camera looking straight down shows the whole table, centred and
 * undistorted, inside the free area of the screen.
 *
 * @param fovDeg vertical field of view of the camera
 * @param aspect width / height of the canvas
 */
export function topDownFrame(
  fovDeg: number,
  aspect: number,
  widthPx: number,
  heightPx: number,
  insets: { x: number; y: number } = TOP_DOWN_INSETS,
  table: { halfLength: number; halfWidth: number } = TABLE_OUTER,
): TopDownFrame {
  const safeAspect = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const portrait = safeAspect < 0.86;
  // On a tall screen the long side of the table runs up the screen.
  const halfAcross = portrait ? table.halfWidth : table.halfLength;
  const halfUp = portrait ? table.halfLength : table.halfWidth;
  const usableX = Math.max(0.35, 1 - (2 * insets.x) / Math.max(1, widthPx));
  const usableY = Math.max(0.35, 1 - (2 * insets.y) / Math.max(1, heightPx));
  const tanV = Math.tan((Math.max(1, Math.min(fovDeg, 170)) * Math.PI) / 360);
  const distance = Math.max(halfUp / (tanV * usableY), halfAcross / (tanV * safeAspect * usableX));
  return { distance, portrait };
}

/** How the bird's-eye shot control charges power while the button is held. */
export const CHARGE = {
  /** Seconds a press must last to become a charge (a shorter click only locks the aim). */
  delay: 0.18,
  /** Seconds from the start of the charge to full power. */
  fullSeconds: 1.4,
  /** Power of the softest shot. */
  min: 0.03,
} as const;

/**
 * Power after holding the button for `heldSeconds` (including the click delay).
 * Gentle at the start so soft shots are easy to dose, then reaches 1 and stays there.
 */
export function chargePower(heldSeconds: number, charge = CHARGE): number {
  const t = Math.min(Math.max((heldSeconds - charge.delay) / charge.fullSeconds, 0), 1);
  const eased = t * t * (3 - 2 * t);
  return charge.min + (1 - charge.min) * eased;
}

/** Shift turns the bird's-eye aim this much slower than the mouse (fine aim). */
export const FINE_AIM = 0.15;

/** Angle from `from` to `to` on the table plane (same convention as `Shot.angle`). */
export function aimAt(from: { x: number; z: number }, to: { x: number; z: number }): number | null {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  if (dx * dx + dz * dz < 1e-10) return null;
  return Math.atan2(dz, dx);
}

/**
 * Next aim. Normally it points straight at the mouse. With fine aim (Shift) it turns only
 * a fraction of how much the mouse moved around the cue ball since the previous event.
 */
export function nextAim(
  current: number,
  target: number,
  previousTarget: number | null,
  fine: boolean,
): number {
  if (!fine || previousTarget === null) return target;
  const moved = Math.atan2(Math.sin(target - previousTarget), Math.cos(target - previousTarget));
  const next = current + moved * FINE_AIM;
  return Math.atan2(Math.sin(next), Math.cos(next));
}

/** What the browser says about the main pointer, from `matchMedia`. */
export type PointerInfo = { coarse: boolean; hover: boolean };

/**
 * Phones and tablets start in the bird's-eye view; computers start in 3D.
 * The main pointer decides: a finger (coarse, no hover) means a touch device. A laptop
 * with a touch screen still has a mouse or touchpad as main pointer, so it stays in 3D.
 */
export function startsTopDown(pointer: PointerInfo): boolean {
  return pointer.coarse && !pointer.hover;
}

/** Reads the main pointer from the browser. Outside a browser it counts as a computer. */
export function mainPointer(): PointerInfo {
  if (typeof matchMedia !== 'function') return { coarse: false, hover: true };
  return {
    coarse: matchMedia('(pointer: coarse)').matches,
    hover: matchMedia('(hover: hover)').matches,
  };
}
