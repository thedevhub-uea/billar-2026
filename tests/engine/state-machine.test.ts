import { describe, expect, it, vi } from 'vitest';
import { PHASES, PHASE_TRANSITIONS } from '@shared';
import { InvalidTransitionError, StateMachine } from '../../src/engine/state-machine';

describe('StateMachine', () => {
  it('follows allowed transitions and notifies changes', () => {
    const onChange = vi.fn();
    const fsm = new StateMachine('menu', PHASE_TRANSITIONS, onChange);
    fsm.transition('round_intro');
    expect(fsm.state).toBe('round_intro');
    expect(onChange).toHaveBeenCalledWith('menu', 'round_intro');
  });

  it('rejects transitions that are not in the table', () => {
    const fsm = new StateMachine('menu', PHASE_TRANSITIONS);
    expect(() => fsm.transition('shop')).toThrow(InvalidTransitionError);
    expect(fsm.state).toBe('menu');
  });

  it('every phase has an entry and only points to known phases', () => {
    for (const phase of PHASES) {
      const targets = PHASE_TRANSITIONS[phase];
      expect(targets).toBeDefined();
      for (const t of targets) expect(PHASES).toContain(t);
    }
  });

  it('every phase is reachable from the menu', () => {
    const seen = new Set<string>(['menu']);
    const queue: (typeof PHASES)[number][] = ['menu'];
    while (queue.length) {
      const current = queue.shift()!;
      for (const next of PHASE_TRANSITIONS[current]) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    expect([...seen].sort()).toEqual([...PHASES].sort());
  });
});
