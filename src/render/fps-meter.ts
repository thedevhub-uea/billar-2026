/**
 * FpsMeter: small developer overlay with the average FPS, our CPU time per frame and the
 * quality preset in use. Hidden by default; F3 shows/hides it (or `?fps=1` in the URL).
 * Developer tool: its texts are not localized.
 */
export interface FpsSource {
  readonly fps: number;
  readonly busyMs: number;
  readonly tier: string;
  readonly isAdaptive: boolean;
}

export const FPS_KEY = 'F3';

export class FpsMeter {
  readonly element: HTMLDivElement;
  private shown = false;
  private elapsed = 0;

  constructor(
    parent: HTMLElement,
    private readonly source: FpsSource,
    private readonly pixelRatio: () => number,
  ) {
    this.element = document.createElement('div');
    this.element.className = 'fps-meter';
    this.element.setAttribute('aria-hidden', 'true');
    Object.assign(this.element.style, {
      position: 'absolute',
      top: '8px',
      left: '8px',
      padding: '4px 8px',
      font: '12px/1.4 ui-monospace, monospace',
      color: '#e8ffe8',
      background: 'rgba(0, 0, 0, 0.6)',
      borderRadius: '6px',
      pointerEvents: 'none',
      whiteSpace: 'pre',
      zIndex: '20',
      display: 'none',
    });
    parent.append(this.element);
  }

  get visible(): boolean {
    return this.shown;
  }

  toggle(): void {
    this.setVisible(!this.shown);
  }

  setVisible(visible: boolean): void {
    this.shown = visible;
    this.element.style.display = visible ? 'block' : 'none';
    if (visible) this.render();
  }

  /** Refreshes the text a few times per second (not every frame). */
  update(dt: number): void {
    if (!this.shown) return;
    this.elapsed += dt;
    if (this.elapsed < 0.25) return;
    this.elapsed = 0;
    this.render();
  }

  dispose(): void {
    this.element.remove();
  }

  private render(): void {
    const s = this.source;
    this.element.textContent =
      `${s.fps.toFixed(0)} FPS · CPU ${s.busyMs.toFixed(1)} ms\n` +
      `calidad ${s.tier}${s.isAdaptive ? ' (auto)' : ''} · px ${this.pixelRatio().toFixed(2)}`;
  }
}
