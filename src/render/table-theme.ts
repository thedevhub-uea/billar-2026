/**
 * Look of the table in one place: colours and the sizes that are only visual
 * (the playing area itself comes from physics: `TableGeometry`).
 *
 * Arcade style with a nod to Balatro: vivid felt with a soft vignette, dark rails with a
 * glowing edge, warm overhead lamp.
 */
import type { BallId } from '@shared';

export const TABLE_THEME = {
  background: '#0d0a1a',
  feltCenter: '#1aa37e',
  feltEdge: '#0b5a47',
  cushion: '#12805f',
  rail: '#241a3d',
  frame: '#140e26',
  neon: '#ff4f6d',
  diamond: '#ffc94d',
  pocket: '#040306',
  pocketRim: '#ffc94d',
  lamp: '#fff1d6',
  hemiSky: '#fff4e0',
  hemiGround: '#2a1f45',
  guide: '#ffffff',
  guideObject: '#ffc94d',
  guideCue: '#7fe3ff',
} as const;

/** Visual sizes in metres. */
export const TABLE_SIZES = {
  /** Width of the rubber cushion, from its nose to the rail. */
  cushionWidth: 0.05,
  /** Height of the cushion top over the felt. */
  cushionHeight: 0.04,
  /** Width of the wooden rail around the cushions. */
  railWidth: 0.13,
  /** How far the table body goes down under the felt. */
  bodyDepth: 0.16,
  /** Height of the overhead lamp. */
  lampHeight: 1.6,
} as const;

/** Standard pool colours. 9..15 use the colour of (id - 8) on a white ball with a band. */
const BASE_COLORS: Record<number, string> = {
  0: '#f7f3e8',
  1: '#f5c21b',
  2: '#1d4fc4',
  3: '#d62b2b',
  4: '#5d2a91',
  5: '#f2701c',
  6: '#14864d',
  7: '#7b1f22',
  8: '#141414',
};

export function ballColor(id: BallId): string {
  if (id >= 9 && id <= 15) return BASE_COLORS[id - 8] ?? '#cccccc';
  return BASE_COLORS[id] ?? '#cccccc';
}

export function isStripe(id: BallId): boolean {
  return id >= 9 && id <= 15;
}
