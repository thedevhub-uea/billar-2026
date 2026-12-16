export class Actions {
  private down = new Set<string>();
  private edges = new Set<string>();
  private abort = new AbortController();

  constructor(
    readonly map: Record<string, string[]>,
    target: Window = window,
  ) {
    const signal = this.abort.signal;
    target.addEventListener(
      'keydown',
      (e) => {
        if (
          e.target instanceof HTMLElement &&
          (e.target.matches('button,select,textarea') ||
            (e.target.matches('input') &&
              (!e.target.matches('[type=range]') || e.code.startsWith('Arrow'))))
        )
          return;
        if (e.repeat) return;
        for (const [action, codes] of Object.entries(this.map))
          if (codes.includes(e.code)) {
            e.preventDefault();
            this.set(action, true, e.code);
          }
      },
      { signal },
    );
    target.addEventListener(
      'keyup',
      (e) => {
        for (const action of Object.keys(this.map)) this.set(action, false, e.code);
      },
      { signal },
    );
    target.addEventListener(
      'blur',
      () => {
        this.down.clear();
        this.edges.clear();
      },
      { signal },
    );
  }
  bind(button: HTMLElement, action: string) {
    const signal = this.abort.signal;
    button.addEventListener(
      'pointerdown',
      (e) => {
        button.setPointerCapture(e.pointerId);
        this.set(action, true, String(e.pointerId));
      },
      { signal },
    );
    button.addEventListener(
      'lostpointercapture',
      (e) => this.set(action, false, String(e.pointerId)),
      { signal },
    );
  }
  private set(action: string, on: boolean, source: string) {
    const id = action + '/' + source;
    if (on) {
      if (!this.down.has(id)) this.edges.add(action);
      this.down.add(id);
    } else this.down.delete(id);
  }
  held(action: string) {
    for (const id of this.down) if (id.startsWith(action + '/')) return true;
    return false;
  }
  take(action: string) {
    return this.edges.delete(action);
  }
  poll(bindings: Record<string, number>, dead = 0.18) {
    const p = navigator.getGamepads?.()[0];

    for (const [action, id] of Object.entries(bindings))
      this.set(action, !!p?.buttons[id]?.pressed, 'pad');
    return [0, 1].map((i) => {
      const x = p?.axes[i] ?? 0;
      return Math.abs(x) < dead ? 0 : x;
    }) as [number, number];
  }
  dispose() {
    this.abort.abort();
    this.down.clear();
    this.edges.clear();
  }
}
