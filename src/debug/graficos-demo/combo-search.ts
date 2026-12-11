/**
 * Demo only: looks for a shot that pots several balls with the toy DemoPhysics, so slow
 * motion can be tried on demand. It simulates on copies (simulate() never mutates its
 * input) and returns the shot; the demo then plays it through the engine like a player.
 */
import type { PhysicsState, ShotInput } from '@shared';
import type { PhysicsPort } from '../../engine/ports';

export interface ComboFound {
  shot: ShotInput;
  potted: number;
}

/**
 * Tries angles and powers in small batches (yielding to the browser between them) and
 * stops as soon as a shot pots at least `want` object balls without potting the cue ball.
 */
export async function findComboShot(
  physics: PhysicsPort,
  state: PhysicsState,
  want = 3,
  angleSteps = 360,
): Promise<ComboFound | null> {
  const powers = [1, 0.85, 0.7, 0.55];
  let best: ComboFound | null = null;
  for (let i = 0; i < angleSteps; i++) {
    // Start straight at the rack and fan out both ways.
    const k = i % 2 === 0 ? i / 2 : -(i + 1) / 2;
    const angle = (k * 2 * Math.PI) / angleSteps;
    for (const power of powers) {
      const shot: ShotInput = { angle, power, spin: { x: 0, y: 0 } };
      const { events } = physics.simulate(state, shot);
      let potted = 0;
      let scratch = false;
      for (const e of events) {
        if (e.type !== 'ball_potted') continue;
        if (e.ball === 0) scratch = true;
        else potted++;
      }
      if (scratch || potted < 2) continue;
      if (!best || potted > best.potted) best = { shot, potted };
      if (potted >= want) return best;
    }
    if (i % 12 === 11) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return best;
}
