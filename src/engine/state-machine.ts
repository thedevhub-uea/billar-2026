/**
 * Generic finite state machine with an explicit transition table.
 * The engine uses it with the phases from shared/phases.ts.
 */
export class InvalidTransitionError extends Error {
  constructor(
    public readonly from: string,
    public readonly to: string,
  ) {
    super(`Invalid transition: ${from} -> ${to}`);
    this.name = 'InvalidTransitionError';
  }
}

export class StateMachine<S extends string> {
  private current: S;

  constructor(
    initial: S,
    private readonly transitions: Readonly<Record<S, readonly S[]>>,
    private readonly onChange?: (from: S, to: S) => void,
  ) {
    this.current = initial;
  }

  get state(): S {
    return this.current;
  }

  is(...states: S[]): boolean {
    return states.includes(this.current);
  }

  can(to: S): boolean {
    return this.transitions[this.current].includes(to);
  }

  transition(to: S): void {
    if (!this.can(to)) throw new InvalidTransitionError(this.current, to);
    const from = this.current;
    this.current = to;
    this.onChange?.(from, to);
  }

  /** Jump without checking the table. Only for restoring a saved game. */
  force(to: S): void {
    this.current = to;
  }
}
