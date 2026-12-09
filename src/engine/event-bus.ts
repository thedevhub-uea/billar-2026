/**
 * Typed publish/subscribe bus.
 *
 * Usage:
 *   const off = bus.on('ball_potted', (e) => playSound(e.ball));
 *   bus.emit('ball_potted', { tick: 10, ball: 3, pocket: 1 });
 *   off(); // stop listening
 *
 * A listener that throws does not stop the other listeners: the error is reported
 * through `onListenerError` (console.error by default) so one broken effect cannot
 * freeze the game.
 */
export type Listener<P> = (payload: P) => void;
export type Unsubscribe = () => void;

export class EventBus<Events extends object> {
  private readonly listeners = new Map<keyof Events, Set<Listener<never>>>();
  private readonly anyListeners = new Set<(name: keyof Events, payload: unknown) => void>();

  constructor(
    private readonly onListenerError: (error: unknown, name: keyof Events) => void = (
      error,
      name,
    ) => console.error(`[EventBus] listener for "${String(name)}" failed`, error),
  ) {}

  on<K extends keyof Events>(name: K, listener: Listener<Events[K]>): Unsubscribe {
    let set = this.listeners.get(name);
    if (!set) {
      set = new Set();
      this.listeners.set(name, set);
    }
    set.add(listener as Listener<never>);
    return () => this.off(name, listener);
  }

  once<K extends keyof Events>(name: K, listener: Listener<Events[K]>): Unsubscribe {
    const off = this.on(name, (payload) => {
      off();
      listener(payload);
    });
    return off;
  }

  off<K extends keyof Events>(name: K, listener: Listener<Events[K]>): void {
    this.listeners.get(name)?.delete(listener as Listener<never>);
  }

  /** Listen to every event. Handy for debugging and for a replay recorder. */
  onAny(listener: (name: keyof Events, payload: unknown) => void): Unsubscribe {
    this.anyListeners.add(listener);
    return () => this.anyListeners.delete(listener);
  }

  emit<K extends keyof Events>(name: K, payload: Events[K]): void {
    const set = this.listeners.get(name);
    if (set) {
      // Copy so listeners can unsubscribe while we iterate.
      for (const listener of [...set]) {
        try {
          (listener as Listener<Events[K]>)(payload);
        } catch (error) {
          this.onListenerError(error, name);
        }
      }
    }
    for (const listener of [...this.anyListeners]) {
      try {
        listener(name, payload);
      } catch (error) {
        this.onListenerError(error, name);
      }
    }
  }

  listenerCount<K extends keyof Events>(name: K): number {
    return this.listeners.get(name)?.size ?? 0;
  }

  clear(): void {
    this.listeners.clear();
    this.anyListeners.clear();
  }
}
