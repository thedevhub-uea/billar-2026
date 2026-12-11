/**
 * ShotInputController: mouse and keyboard → aim, power, spin and a `ShotInput`.
 *
 * It never applies forces. It reports decisions through callbacks (wired to the engine by
 * GameView): charge started, charge cancelled, shot released, cue ball placed.
 *
 * - Aim: mouse position converted to table coordinates; direction = cue ball → that point.
 *   Shift = fine aim (turns much slower).
 * - Hold left button = charge (smooth curve, capped), release = shoot.
 *   Esc or right button while charging = cancel.
 * - Right click (not charging) = spin picker. The browser context menu is blocked.
 * - Input is ignored while balls move or when it is not the player's turn.
 * - Ball in hand (`placing`): the cue ball follows the mouse; click to place it.
 */
import type { Object3D } from 'three';
import type { ShotInput, Vec2 } from '@shared';
import type { CameraController } from '../cameras/camera-controller';
import type { GameView } from '../render/contracts';
import type { FrameSource } from '../render/frame-source';
import { CueStick } from './cue-stick';
import { ShotOverlays, type HintMemory } from './shot-overlays';
import {
  DEFAULT_POWER_CURVE,
  aimAngle,
  clampToTable,
  nextAimAngle,
  powerFromHold,
} from './shot-math';
import { SHOT_TEXTS } from './strings';

export interface ShotCallbacks {
  onChargeStart(): void;
  onChargeCancel(): void;
  onShot(shot: ShotInput): void;
  onPlaceCueBall(pos: Vec2): void;
}

export interface ShotInputDeps {
  canvas: HTMLCanvasElement;
  overlayParent: HTMLElement;
  sceneParent: Object3D;
  cameras: CameraController;
  frames: FrameSource;
  game: GameView;
  ballRadius: () => number;
  hints: HintMemory;
  listen: (
    target: EventTarget,
    type: string,
    handler: (event: never) => void,
    options?: AddEventListenerOptions,
  ) => void;
}

export class ShotInputController {
  readonly cue: CueStick;
  readonly overlays: ShotOverlays;
  private aim = 0;
  private lastRaw: number | null = null;
  private fine = false;
  private charging = false;
  private held = 0;
  private power = 0;
  private spin = { x: 0, y: 0 };
  private pointer: Vec2 | null = null;
  private placePos: Vec2 | null = null;
  private hasAimed = false;

  constructor(
    private readonly deps: ShotInputDeps,
    private readonly callbacks: ShotCallbacks,
  ) {
    this.cue = new CueStick(deps.sceneParent);
    this.overlays = new ShotOverlays(deps.overlayParent, (spin) => (this.spin = spin));
    const { canvas, listen } = deps;
    listen(canvas, 'pointermove', (e: PointerEvent) => this.onPointerMove(e));
    listen(canvas, 'pointerdown', (e: PointerEvent) => this.onPointerDown(e));
    listen(window, 'pointerup', (e: PointerEvent) => this.onPointerUp(e));
    listen(canvas, 'contextmenu', (e: MouseEvent) => e.preventDefault());
    listen(deps.overlayParent, 'contextmenu', (e: MouseEvent) => e.preventDefault());
    listen(window, 'keydown', (e: KeyboardEvent) => this.onKey(e, true));
    listen(window, 'keyup', (e: KeyboardEvent) => this.onKey(e, false));
    listen(window, 'blur', () => this.cancel());
  }

  get aimAngle(): number {
    return this.aim;
  }

  get currentSpin(): { x: number; y: number } {
    return this.spin;
  }

  get isCharging(): boolean {
    return this.charging;
  }

  get currentPower(): number {
    return this.power;
  }

  /** True when the player may aim and shoot right now. */
  get canShoot(): boolean {
    const { game } = this.deps;
    return game.turn === 'player' && (game.phase === 'aiming' || game.phase === 'charging');
  }

  get isPlacing(): boolean {
    return this.deps.game.turn === 'player' && this.deps.game.phase === 'placing';
  }

  /** Where the cue ball would go while placing with ball in hand (for drawing a ghost). */
  get placingPosition(): Vec2 | null {
    return this.isPlacing ? this.placePos : null;
  }

  /** Points the aim somewhere sensible at the start of a turn (before the mouse moves). */
  resetAim(angle: number): void {
    this.aim = angle;
    this.lastRaw = null;
    this.hasAimed = false;
  }

  update(dt: number): void {
    const cuePose = this.deps.frames.ball(0);
    const r = this.deps.ballRadius();
    // The engine may have left `charging` on its own (shot played, game reset...).
    if (this.charging && this.deps.game.phase !== 'charging') this.charging = false;

    if (this.charging) {
      this.held += dt;
      this.power = powerFromHold(this.held, DEFAULT_POWER_CURVE);
    }
    if (this.canShoot && cuePose && !cuePose.potted) {
      this.cue.aim(cuePose.x, cuePose.z, r, this.aim, this.charging ? this.power : 0, this.spin);
      if (this.charging) this.placePowerBar(cuePose.x, cuePose.z);
      else this.overlays.hidePower();
    } else {
      this.cue.hide();
      this.overlays.hidePower();
      if (this.overlays.spinOpen && !this.canShoot) this.overlays.closeSpin();
    }
    this.cue.update(dt);
    this.updateHint();
  }

  dispose(): void {
    this.cue.dispose();
    this.overlays.dispose();
  }

  // ------------------------------------------------------------------ events

  private onPointerMove(event: PointerEvent): void {
    this.fine = event.shiftKey;
    const point = this.pickTable(event);
    if (!point) return;
    this.pointer = point;
    if (this.isPlacing) {
      const table = this.deps.game.table?.table;
      if (table)
        this.placePos = clampToTable(point, table.width, table.height, this.deps.ballRadius());
      return;
    }
    if (!this.canShoot || this.charging) return; // aim is locked while charging
    const cue = this.deps.frames.ball(0);
    if (!cue) return;
    const raw = aimAngle(cue, point);
    if (raw === null) return;
    this.aim = nextAimAngle(this.aim, raw, this.lastRaw ?? raw, this.fine && this.hasAimed);
    this.lastRaw = raw;
    this.hasAimed = true;
  }

  private onPointerDown(event: PointerEvent): void {
    this.deps.canvas.focus();
    if (event.button === 2) {
      event.preventDefault();
      if (this.charging) this.cancel();
      else if (this.canShoot) {
        if (this.overlays.spinOpen) this.overlays.closeSpin();
        else this.overlays.openSpin();
      }
      return;
    }
    if (event.button !== 0 || this.overlays.spinOpen) return;
    if (this.isPlacing) {
      this.onPointerMove(event);
      if (this.placePos) this.callbacks.onPlaceCueBall({ ...this.placePos });
      return;
    }
    if (!this.canShoot || this.deps.game.phase !== 'aiming') return;
    this.onPointerMove(event);
    this.charging = true;
    this.held = 0;
    this.power = powerFromHold(0);
    this.callbacks.onChargeStart();
  }

  private onPointerUp(event: PointerEvent): void {
    if (event.button !== 0 || !this.charging) return;
    this.charging = false;
    this.overlays.hidePower();
    this.cue.strike();
    this.deps.hints.markSeen();
    this.callbacks.onShot({
      angle: this.aim,
      power: Math.round(this.power * 1000) / 1000,
      spin: { ...this.spin },
    });
  }

  private onKey(event: KeyboardEvent, down: boolean): void {
    if (isTyping(event)) return;
    if (event.key === 'Shift') this.fine = down;
    if (down && event.key === 'Escape') {
      if (this.charging) this.cancel();
      else this.overlays.closeSpin();
    }
  }

  private cancel(): void {
    if (!this.charging) return;
    this.charging = false;
    this.power = 0;
    this.overlays.hidePower();
    this.callbacks.onChargeCancel();
  }

  // ------------------------------------------------------------------ helpers

  private pickTable(event: { clientX: number; clientY: number }): Vec2 | null {
    const rect = this.deps.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return this.deps.cameras.screenToTable(
      event.clientX - rect.left,
      event.clientY - rect.top,
      rect.width,
      rect.height,
    );
  }

  private placePowerBar(x: number, z: number): void {
    // Anchor next to the cue: a bit behind the cue ball along the cue.
    const back = 0.18 + this.power * 0.12;
    const rect = this.deps.canvas.getBoundingClientRect();
    const { x: sx, y: sy } = this.deps.cameras.tableToScreen(
      { x: x - Math.cos(this.aim) * back, z: z - Math.sin(this.aim) * back },
      rect.width,
      rect.height,
    );
    this.overlays.showPower(
      Math.min(Math.max(sx + 34, 20), rect.width - 20),
      Math.min(Math.max(sy - 16, 140), rect.height - 10),
      this.power,
    );
  }

  private updateHint(): void {
    const hints = this.deps.hints;
    if (hints.wasSeen) {
      if (this.hintShown) {
        this.overlays.hideHint();
        this.hintShown = null;
      }
      return;
    }
    const text = this.isPlacing ? SHOT_TEXTS.hintPlacing : this.canShoot ? SHOT_TEXTS.hint : null;
    if (text === this.hintShown) return;
    this.hintShown = text;
    if (text) this.overlays.showHint(text, this.isPlacing ? undefined : SHOT_TEXTS.hintFine);
    else this.overlays.hideHint();
  }

  private hintShown: string | null = null;
}

function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  return !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}
