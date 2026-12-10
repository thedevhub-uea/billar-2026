/**
 * BallLabels: the number of every ball, always readable.
 *
 * A disc with the number (white disc, black bold number, ring in the ball colour) that
 * never rotates with the ball, is drawn on top of everything and is centred on the ball,
 * like the white circle of a real ball seen from above. Its size on screen follows the
 * ball but never drops below a readable minimum, so it is legible on small screens too.
 * It can be switched off from the settings (`setVisible`).
 */
import {
  CanvasTexture,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Object3D,
  type Texture,
} from 'three';
import type { BallId } from '@shared';
import { createCanvas } from './ball-textures';
import type { TableFrame } from './contracts';
import { ballColor, isStripe } from './table-theme';

export interface LabelSizing {
  /** World units per screen pixel with the current camera zoom. */
  worldPerPixel: number;
}

/** On-screen diameter of a label: a share of the ball, within readable limits (CSS px). */
export const LABEL_PX = { min: 16, max: 30, ofBall: 0.66 } as const;

/** Label diameter in pixels for a ball that measures `ballPx` pixels across. */
export function labelPixels(ballPx: number): number {
  return Math.min(Math.max(ballPx * LABEL_PX.ofBall, LABEL_PX.min), LABEL_PX.max);
}

export class BallLabels {
  readonly group: Object3D;
  private readonly sprites = new Map<BallId, Sprite>();
  private readonly textures: Texture[] = [];
  private enabled = true;

  constructor(
    parent: Object3D,
    private readonly radius: number,
    ids: readonly BallId[] = Array.from({ length: 15 }, (_, i) => i + 1),
  ) {
    this.group = parent;
    for (const id of ids) {
      const texture = new CanvasTexture(drawLabel(id));
      texture.colorSpace = SRGBColorSpace;
      this.textures.push(texture);
      const material = new SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new Sprite(material);
      sprite.renderOrder = 20; // after balls, guides and cue
      sprite.name = `label-${id}`;
      sprite.visible = false;
      this.sprites.set(id, sprite);
      parent.add(sprite);
    }
  }

  setVisible(visible: boolean): void {
    this.enabled = visible;
    if (!visible) for (const sprite of this.sprites.values()) sprite.visible = false;
  }

  get visible(): boolean {
    return this.enabled;
  }

  update(frame: TableFrame, sizing: LabelSizing): void {
    if (!this.enabled) return;
    const r = this.radius;
    const unit = sizing.worldPerPixel;
    const size = unit * labelPixels((2 * r) / unit);
    const seen = new Set<BallId>();
    for (const pose of frame.balls) {
      const sprite = this.sprites.get(pose.id);
      if (!sprite) continue;
      seen.add(pose.id);
      sprite.visible = !pose.potted;
      if (pose.potted) continue;
      sprite.position.set(pose.x, 2 * r + 0.002, pose.z);
      sprite.scale.setScalar(size);
    }
    for (const [id, sprite] of this.sprites) if (!seen.has(id)) sprite.visible = false;
  }

  dispose(): void {
    for (const sprite of this.sprites.values()) {
      sprite.material.dispose();
      sprite.removeFromParent();
    }
    for (const texture of this.textures) texture.dispose();
    this.sprites.clear();
  }
}

function drawLabel(id: BallId): HTMLCanvasElement {
  const size = 96;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const c = size / 2;
  // Dark outline so the disc stands out on the white cue ball and on yellow/white felt glare.
  ctx.fillStyle = 'rgba(10, 8, 20, 0.9)';
  ctx.beginPath();
  ctx.arc(c, c, c - 1, 0, Math.PI * 2);
  ctx.fill();
  // Ring in the ball colour; stripes only colour a band, so they differ by shape too.
  ctx.fillStyle = isStripe(id) ? '#fbf8ef' : ballColor(id);
  ctx.beginPath();
  ctx.arc(c, c, c - 5, 0, Math.PI * 2);
  ctx.fill();
  if (isStripe(id)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, c - c * 0.42, size, c * 0.84);
    ctx.clip();
    ctx.fillStyle = ballColor(id);
    ctx.beginPath();
    ctx.arc(c, c, c - 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fbf8ef';
  ctx.beginPath();
  ctx.arc(c, c, c - 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.font = `800 ${id >= 10 ? 40 : 46}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(id), c, c + 3);
  return canvas;
}
