/**
 * DOM overlays of the shot control: power bar next to the cue, spin picker, spin badge
 * and the first-time hint. Plain DOM over the canvas (crisp text, accessible, cheap).
 */
import type { KeyValueStore } from '../storage/key-value-store';
import { MAX_SPIN_OFFSET, describeSpin, spinFromPointer } from './shot-math';
import { SHOT_TEXTS } from './strings';

const STYLE_ID = 'shot-overlays-style';
const CSS = `
.shot-layer { position: absolute; inset: 0; pointer-events: none; font: 600 14px system-ui, sans-serif; color: #f6f2ff; }
.shot-power { position: absolute; width: 14px; height: 120px; border-radius: 8px; background: rgba(10,8,22,.78);
  border: 2px solid rgba(255,255,255,.75); transform: translate(-50%, -100%); display: none; overflow: hidden; }
.shot-power > i { position: absolute; left: 0; right: 0; bottom: 0; height: 0;
  background: linear-gradient(to top, #35e08a, #ffd24d 60%, #ff4f6d); }
.shot-power > b { position: absolute; left: 0; right: 0; top: 0; height: 2px; background: #fff; opacity: .7; }
.shot-spin { position: absolute; inset: 0; display: none; align-items: center; justify-content: center;
  background: rgba(8,6,18,.55); pointer-events: auto; }
.shot-spin.open { display: flex; }
.shot-spin figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.shot-spin .ball { position: relative; width: 240px; height: 240px; border-radius: 50%; cursor: crosshair;
  background: radial-gradient(circle at 38% 32%, #ffffff, #efe9dc 55%, #c9c1b0); box-shadow: 0 10px 40px #000a; }
.shot-spin .limit { position: absolute; inset: ${((1 - MAX_SPIN_OFFSET) / 2) * 100}%; border-radius: 50%;
  border: 2px dashed #0004; }
.shot-spin .cross { position: absolute; inset: 0; background:
  linear-gradient(#0002, #0002) center/2px 100% no-repeat, linear-gradient(#0002, #0002) center/100% 2px no-repeat; }
.shot-spin .dot { position: absolute; width: 22px; height: 22px; border-radius: 50%; background: #4fa3ff;
  border: 3px solid #fff; box-shadow: 0 0 0 2px #1d2a5a; transform: translate(-50%, -50%); }
.shot-spin .lbl { position: absolute; font-size: 12px; color: #333; }
.shot-spin button { pointer-events: auto; font: inherit; padding: 6px 14px; border-radius: 8px; border: 0;
  background: #f6f2ff; color: #1a1430; cursor: pointer; }
.shot-badge { position: absolute; right: 16px; bottom: 16px; display: flex; align-items: center; gap: 8px;
  padding: 6px 10px 6px 6px; border-radius: 22px; background: rgba(10,8,22,.75); }
.shot-badge .mini { position: relative; width: 30px; height: 30px; border-radius: 50%; background: #efe9dc; }
.shot-badge .mini i { position: absolute; width: 8px; height: 8px; border-radius: 50%; background: #4fa3ff;
  border: 1px solid #fff; transform: translate(-50%, -50%); }
.shot-hint { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); max-width: 92%;
  padding: 10px 16px; border-radius: 12px; background: rgba(10,8,22,.85); border: 1px solid #ffc94d88;
  text-align: center; line-height: 1.4; transition: opacity .4s; }
.shot-hint small { display: block; opacity: .75; font-weight: 500; }
`;

export class ShotOverlays {
  readonly layer: HTMLDivElement;
  private readonly power: HTMLDivElement;
  private readonly powerFill: HTMLElement;
  private readonly spinPanel: HTMLDivElement;
  private readonly spinBall: HTMLDivElement;
  private readonly spinDot: HTMLDivElement;
  private readonly badgeDot: HTMLElement;
  private readonly badgeText: HTMLElement;
  private readonly hint: HTMLDivElement;
  private spin = { x: 0, y: 0 };

  constructor(
    container: HTMLElement,
    private readonly onSpin: (spin: { x: number; y: number }) => void,
  ) {
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.append(style);
    }
    this.layer = el('div', 'shot-layer');
    this.power = el('div', 'shot-power');
    this.power.setAttribute('role', 'meter');
    this.power.setAttribute('aria-label', SHOT_TEXTS.power);
    this.power.setAttribute('aria-valuemin', '0');
    this.power.setAttribute('aria-valuemax', '100');
    this.powerFill = el('i');
    this.power.append(this.powerFill, el('b'));

    this.spinPanel = el('div', 'shot-spin');
    this.spinPanel.setAttribute('role', 'dialog');
    this.spinPanel.setAttribute('aria-label', SHOT_TEXTS.spinTitle);
    const figure = el('figure');
    const title = el('div');
    title.textContent = SHOT_TEXTS.spinTitle;
    this.spinBall = el('div', 'ball');
    this.spinDot = el('div', 'dot');
    const labels: [string, string][] = [
      [SHOT_TEXTS.spin.follow, 'top:8px;left:50%;transform:translateX(-50%)'],
      [SHOT_TEXTS.spin.draw, 'bottom:8px;left:50%;transform:translateX(-50%)'],
      ['◀', 'left:8px;top:50%;transform:translateY(-50%)'],
      ['▶', 'right:8px;top:50%;transform:translateY(-50%)'],
    ];
    this.spinBall.append(el('div', 'cross'), el('div', 'limit'));
    for (const [text, css] of labels) {
      const lbl = el('span', 'lbl');
      lbl.textContent = text;
      lbl.style.cssText = css;
      this.spinBall.append(lbl);
    }
    this.spinBall.append(this.spinDot);
    const reset = el('button');
    reset.type = 'button';
    reset.textContent = SHOT_TEXTS.spinReset;
    const help = el('small');
    help.textContent = SHOT_TEXTS.spinClose;
    figure.append(title, this.spinBall, reset, help);
    this.spinPanel.append(figure);

    const badge = el('div', 'shot-badge');
    const mini = el('div', 'mini');
    this.badgeDot = el('i');
    mini.append(this.badgeDot);
    this.badgeText = el('span');
    badge.append(mini, this.badgeText);

    this.hint = el('div', 'shot-hint');
    this.hint.setAttribute('role', 'status');
    this.hint.style.display = 'none';

    this.layer.append(this.power, badge, this.hint, this.spinPanel);
    container.append(this.layer);

    // Spin picking: click or drag on the big ball.
    const pick = (event: PointerEvent) => {
      const rect = this.spinBall.getBoundingClientRect();
      const r = rect.width / 2;
      this.setSpin(spinFromPointer(event.clientX - rect.left - r, event.clientY - rect.top - r, r));
    };
    this.spinBall.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      this.spinBall.setPointerCapture(event.pointerId);
      pick(event);
    });
    this.spinBall.addEventListener('pointermove', (event) => {
      if (this.spinBall.hasPointerCapture(event.pointerId)) pick(event);
    });
    reset.addEventListener('click', () => this.setSpin({ x: 0, y: 0 }));
    // Click outside the ball closes the picker.
    this.spinPanel.addEventListener('pointerdown', (event) => {
      if (event.target === this.spinPanel) this.closeSpin();
    });
    this.spinPanel.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      this.closeSpin();
    });
    this.setSpin({ x: 0, y: 0 });
  }

  // ------------------------------------------------------------------ power

  showPower(screenX: number, screenY: number, power: number): void {
    this.power.style.display = 'block';
    this.power.style.left = `${screenX}px`;
    this.power.style.top = `${screenY}px`;
    this.powerFill.style.height = `${Math.round(power * 100)}%`;
    this.power.setAttribute('aria-valuenow', String(Math.round(power * 100)));
  }

  hidePower(): void {
    this.power.style.display = 'none';
  }

  // ------------------------------------------------------------------ spin

  get spinOpen(): boolean {
    return this.spinPanel.classList.contains('open');
  }

  openSpin(): void {
    this.spinPanel.classList.add('open');
  }

  closeSpin(): void {
    this.spinPanel.classList.remove('open');
  }

  setSpin(spin: { x: number; y: number }): void {
    this.spin = spin;
    const toPercent = (v: number) => `${50 + v * 50}%`;
    this.spinDot.style.left = toPercent(spin.x);
    this.spinDot.style.top = toPercent(-spin.y);
    this.badgeDot.style.left = toPercent(spin.x);
    this.badgeDot.style.top = toPercent(-spin.y);
    this.badgeText.textContent = describeSpin(spin)
      .map((kind) => SHOT_TEXTS.spin[kind])
      .join(' + ');
    this.onSpin(this.spin);
  }

  // ------------------------------------------------------------------ hint

  showHint(text: string, detail?: string): void {
    this.hint.replaceChildren(document.createTextNode(text));
    if (detail) {
      const small = el('small');
      small.textContent = detail;
      this.hint.append(small);
    }
    this.hint.style.display = 'block';
    this.hint.style.opacity = '1';
  }

  hideHint(): void {
    this.hint.style.opacity = '0';
    setTimeout(() => {
      if (this.hint.style.opacity === '0') this.hint.style.display = 'none';
    }, 400);
  }

  dispose(): void {
    this.layer.remove();
  }
}

/** Remembers whether the first-time hint was already shown (only after the first shot). */
export class HintMemory {
  static readonly KEY = 'pocket-chaos:graphics:hint-seen';
  private seen = false;

  constructor(private readonly store?: KeyValueStore) {}

  async load(): Promise<boolean> {
    try {
      this.seen = (await this.store?.get(HintMemory.KEY)) === '1';
    } catch {
      this.seen = false;
    }
    return this.seen;
  }

  get wasSeen(): boolean {
    return this.seen;
  }

  markSeen(): void {
    if (this.seen) return;
    this.seen = true;
    void this.store?.set(HintMemory.KEY, '1').catch(() => undefined);
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
