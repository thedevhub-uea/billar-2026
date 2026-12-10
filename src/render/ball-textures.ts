/**
 * THE single place where ball textures come from.
 *
 * Today they are drawn in a canvas (solid colour or white with a colour band, plus the
 * number painted twice on the equator). When the art group delivers the final textures,
 * use `createBallTextures({ urlPattern: '/textures/balls/{id}.webp' })` and nothing else
 * changes: balls that fail to load keep the procedural texture.
 */
import { CanvasTexture, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import type { BallId } from '@shared';
import { ballColor, isStripe } from './table-theme';

export interface BallTextureSource {
  get(id: BallId): Texture;
  dispose(): void;
}

export interface BallTextureOptions {
  /** Width in pixels of the equirectangular map (height is half). */
  size: number;
  /** If set, final textures are loaded from here (`{id}` is replaced by the ball number). */
  urlPattern?: string;
}

export function createBallTextures(options: BallTextureOptions): BallTextureSource {
  const procedural = new ProceduralBallTextures(options.size);
  return options.urlPattern ? new FileBallTextures(options.urlPattern, procedural) : procedural;
}

export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Equirectangular canvas textures that match the UV layout of `SphereGeometry`. */
export class ProceduralBallTextures implements BallTextureSource {
  private readonly cache = new Map<BallId, Texture>();

  constructor(private readonly size: number) {}

  get(id: BallId): Texture {
    let texture = this.cache.get(id);
    if (!texture) {
      texture = new CanvasTexture(drawBall(id, this.size));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
      this.cache.set(id, texture);
    }
    return texture;
  }

  dispose(): void {
    for (const texture of this.cache.values()) texture.dispose();
    this.cache.clear();
  }
}

class FileBallTextures implements BallTextureSource {
  private readonly cache = new Map<BallId, Texture>();
  private readonly loader = new TextureLoader();

  constructor(
    private readonly urlPattern: string,
    private readonly fallback: BallTextureSource,
  ) {}

  get(id: BallId): Texture {
    let texture = this.cache.get(id);
    if (!texture) {
      // Show the procedural one until the file arrives (or forever if it fails).
      texture = this.fallback.get(id).clone();
      const target = texture;
      this.loader.load(this.urlPattern.replace('{id}', String(id)), (loaded) => {
        target.image = loaded.image;
        target.colorSpace = SRGBColorSpace;
        target.needsUpdate = true;
        loaded.dispose();
      });
      this.cache.set(id, texture);
    }
    return texture;
  }

  dispose(): void {
    for (const texture of this.cache.values()) texture.dispose();
    this.cache.clear();
    this.fallback.dispose();
  }
}

/**
 * Canvas is W x W/2. At the equator one pixel covers the same angle in both directions,
 * so circles drawn there stay round on the sphere.
 */
function drawBall(id: BallId, width: number): HTMLCanvasElement {
  const height = width / 2;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const color = ballColor(id);

  ctx.fillStyle = id === 0 || isStripe(id) ? '#f7f3e8' : color;
  ctx.fillRect(0, 0, width, height);

  if (isStripe(id)) {
    // Band between latitudes ±38°, clearly different from a solid ball from any side.
    const band = height * (38 / 90) * 0.5;
    ctx.fillStyle = color;
    ctx.fillRect(0, height / 2 - band, width, band * 2);
  }

  // Number circles on opposite sides of the equator (u = 0.25 and 0.75).
  const r = height * 0.16;
  for (const u of [0.25, 0.75]) {
    const x = width * u;
    const y = height / 2;
    if (id === 0) {
      // Red dot on the cue ball so its spin can be seen.
      ctx.fillStyle = '#d62b2b';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.fillStyle = '#fbf8ef';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = `bold ${Math.round(r * 1.25)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(id), x, y + r * 0.06);
    if (id === 6 || id === 9) {
      // Underline 6 and 9 so they cannot be confused when upside down.
      ctx.fillRect(x - r * 0.35, y + r * 0.62, r * 0.7, r * 0.1);
    }
  }
  return canvas;
}
