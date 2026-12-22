/**
 * Connects the engine to the SaveManager: the game is saved automatically every time it
 * reaches a phase that can be resumed (after each evaluated shot, between rounds...).
 * Reloading the page then continues exactly from there.
 */
import { isResumablePhase } from '@shared';
import type { GameEngine } from '../engine/game-engine';
import type { SaveManager } from './save-manager';

export interface AutosaveHandle {
  /** Stops autosaving. */
  detach(): void;
  /** Resolves when every pending save has been written (useful in tests). */
  flush(): Promise<void>;
}

export function attachAutosave(engine: GameEngine, saves: SaveManager): AutosaveHandle {
  let pending: Promise<unknown> = Promise.resolve();

  const run = (task: () => Promise<unknown>) => {
    pending = pending.then(task).catch((error: unknown) => {
      console.error('[autosave] save failed', error);
      engine.bus.emit('save_failed', { reason: (error as Error)?.message ?? String(error) });
    });
  };

  const saveGame = () => {
    const snapshot = engine.snapshot();
    run(() => saves.save({ game: snapshot }));
  };

  const offs = [
    engine.bus.on('phase_changed', ({ from, to }) => {
      if (engine.twoPlayers) return;
      if (to === 'menu') {
        // The game was abandoned or finished: there is nothing to continue.
        run(() => saves.clearGame());
        return;
      }
      if (from === 'menu' && to === 'round_intro' && engine.mode === 'run') {
        run(() => saves.updateProfile((p) => ({ ...p, runsPlayed: p.runsPlayed + 1 })));
      }
      if (isResumablePhase(to)) saveGame();
    }),
    engine.bus.on('round_won', ({ round }) => {
      run(() => saves.updateProfile((p) => ({ ...p, bestRound: Math.max(p.bestRound, round) })));
    }),
    // Purchases in the shop / card picks change the run without changing the phase.
    engine.bus.on('run_updated', () => {
      if (engine.phase === 'shop' || engine.phase === 'reward') saveGame();
    }),
  ];

  return {
    detach: () => offs.forEach((off) => off()),
    flush: async () => {
      // Wait until the chain stops growing.
      let last: Promise<unknown>;
      do {
        last = pending;
        await last;
      } while (last !== pending);
    },
  };
}
