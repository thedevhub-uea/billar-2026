/**
 * Graphics quality presets and the pure logic that picks one (no Three.js, no DOM).
 * QualityManager (quality-manager.ts) applies them to the renderer.
 */

export type QualityTier = 'low' | 'medium' | 'high';

export const QUALITY_TIERS: readonly QualityTier[] = ['low', 'medium', 'high'];

export interface QualitySettings {
  tier: QualityTier;
  /** Upper limit for `devicePixelRatio`. */
  maxPixelRatio: number;
  /** MSAA. Fixed when the renderer is created (WebGL cannot change it later). */
  antialias: boolean;
  /** 'blob' = cheap dark disc under each ball; 'hard'/'soft' = real shadow map. */
  shadows: 'blob' | 'hard' | 'soft';
  shadowMapSize: number;
  /** Width and height segments of the ball spheres. */
  sphereSegments: readonly [number, number];
  /** Width in pixels of each ball texture (height is half). */
  ballTextureSize: number;
  /** Lighting model of balls and felt. */
  materials: 'lambert' | 'phong' | 'standard';
  /** Reflections from a generated room environment. */
  envMap: boolean;
}

export const QUALITY_PRESETS: Readonly<Record<QualityTier, Readonly<QualitySettings>>> = {
  low: {
    tier: 'low',
    maxPixelRatio: 1,
    antialias: false,
    shadows: 'blob',
    shadowMapSize: 0,
    sphereSegments: [20, 14],
    ballTextureSize: 256,
    materials: 'lambert',
    envMap: false,
  },
  medium: {
    tier: 'medium',
    maxPixelRatio: 1.5,
    antialias: true,
    shadows: 'hard',
    shadowMapSize: 1024,
    sphereSegments: [32, 20],
    ballTextureSize: 512,
    materials: 'phong',
    envMap: false,
  },
  high: {
    tier: 'high',
    maxPixelRatio: 2,
    antialias: true,
    shadows: 'soft',
    shadowMapSize: 2048,
    sphereSegments: [48, 32],
    ballTextureSize: 1024,
    materials: 'standard',
    envMap: true,
  },
};

export function lowerTier(tier: QualityTier): QualityTier | null {
  const i = QUALITY_TIERS.indexOf(tier);
  return i > 0 ? (QUALITY_TIERS[i - 1] ?? null) : null;
}

export function higherTier(tier: QualityTier): QualityTier | null {
  const i = QUALITY_TIERS.indexOf(tier);
  return i >= 0 && i < QUALITY_TIERS.length - 1 ? (QUALITY_TIERS[i + 1] ?? null) : null;
}
