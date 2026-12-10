/**
 * BallLabels: the number of every ball, always readable.
 *
 * A disc with the number (white disc, black bold number, ring in the ball colour) that
 * always faces the camera, is drawn on top of everything and keeps the same size on
 * screen in 2D and 3D, even while the ball rolls.
 * - 2D (top view): centred on the ball, like the white circle of a real ball.
 * - 3D: floating just above the ball.
 * It can be switched off from the settings (`setVisible`).
 */
import type {
  Vector3} from 'three';
import {
  CanvasTexture,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Camera,
  type Object3D,
  type Texture,
} from 'three';
import type { BallId } from '@shared';
import { createCanvas } from './ball-textures';
import type { TableFrame } from './contracts';
import { ballColor, isStripe } from './table-theme';

export interface LabelSizing {
  /** World units per screen pixel at a world position (depends on the active camera). */
  worldPerPixel(position: Vector3, camera: Camera): number;
  is2D: boolean;
}

const LABEL_PX = { top: 17, perspective: 21 } as const;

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

  update(frame: TableFrame, camera: Camera, sizing: LabelSizing): void {
    if (!this.enabled) return;
    const r = this.radius;
    const px = sizing.is2D ? LABEL_PX.top : LABEL_PX.perspective;
    const seen = new Set<BallId>();
    for (const pose of frame.balls) {
      const sprite = this.sprites.get(pose.id);
      if (!sprite) continue;
      seen.add(pose.id);
      sprite.visible = !pose.potted;
      if (pose.potted) continue;
      if (sizing.is2D) {
        sprite.position.set(pose.x, 2 * r + 0.002, pose.z);
      } else {
        sprite.position.set(pose.x, r * 2, pose.z);
      }
      const unit = sizing.worldPerPixel(sprite.position, camera);
      sprite.scale.setScalar(unit * px);
      if (!sizing.is2D) {
        // Lift it by its own half size plus a gap so it sits above the ball on screen.
        sprite.position.y = r * 2 + unit * (px * 0.5 + 3);
      }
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
