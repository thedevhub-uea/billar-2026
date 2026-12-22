import { z } from 'zod';
import { GameEngine } from '../../engine/game-engine';
import type { CpuDecision } from '../../ai/types';
import { createGameRules } from '../../rules';
import { scoreShot } from '../../scoring';
import { progression } from '../../run';
import { engineSnapshotSchema } from '../../storage/save-schema';
import { ENGINE_VERSION, PHYSICS_TICK_RATE } from '@shared';
import type { Playback } from '../../engine/game-engine';
import { gameWorld, loadTable, gamePhysics } from './game-physics';

// Sample a bounded replay in the dedicated table worker. No gameplay or solver
// state is mutated. The official end state always replaces the cosmetic trail.
function replay(playback: Readonly<Playback>) {
  const world = gameWorld();
  loadTable(world, playback.before, playback.shot);
  const frames: number[][] = [];
  const stride = PHYSICS_TICK_RATE / 30;
  for (let tick = 0; tick <= Math.min(playback.endTick, 3 * PHYSICS_TICK_RATE); tick++) {
    if (tick % stride === 0) {
      const row: number[] = [];
      for (const ball of playback.before.balls) {
        const b = world.balls[ball.id]!;
        if (!ball.potted && b.active && b.bag < 0 && b.p.y >= 0)
          row.push(ball.id, Math.round(b.p.x * 1000), Math.round(b.p.z * 1000));
      }
      frames.push(row);
    }
    world.advance(1 / PHYSICS_TICK_RATE);
  }
  return frames;
}
const command = z.strictObject({
  revision: z.number().int().min(0).max(11),
  angle: z.number().min(-Math.PI).max(Math.PI),
  power: z.number().min(0.01).max(1),
  spin: z.strictObject({ x: z.number().min(-1).max(1), y: z.number().min(-1).max(1) }),
  cuePos: z
    .strictObject({ x: z.number().min(-1.27).max(1.27), z: z.number().min(-0.635).max(0.635) })
    .optional(),
});
/** The second seat fulfills the existing decision port. The local CPU is unchanged. */
export function validateDuel(data: unknown) {
  const game = engineSnapshotSchema.parse(data);
  if (
    game.mode !== 'duel' ||
    game.variant !== 'nine' ||
    game.style !== 'chaos' ||
    game.physics.engineVersion !== ENGINE_VERSION ||
    game.physics.balls.length !== 10 ||
    game.phase === 'round_intro' ||
    game.shotCount > 12
  )
    throw Error('Incompatible table');
  return game;
}
export function onlineDuel(seed: string, saved?: unknown) {
  let trail: number[][] = [];
  let choose: ((decision: CpuDecision) => void) | undefined;
  const engine = new GameEngine({
    ports: {
      rules: createGameRules('loss'),
      physics: gamePhysics,
      run: progression,
      scoring: { score: scoreShot },
      cpu: {
        chooseDecision: () =>
          new Promise((resolve) => {
            choose = resolve;
          }),
      },
    },
  });
  if (saved !== undefined) engine.restore(validateDuel(saved));
  else {
    engine.startDuel('normal', seed, 'nine', 'chaos');
    engine.beginRound();
  }
  const state = () => {
    const snapshot = engine.snapshot()!;
    const { sides, physics, last, winner } = snapshot;
    return {
      type: 'table',
      revision: sides.player.shots + sides.cpu.shots,
      turn: engine.turn === 'player' ? 0 : 1,
      over: engine.phase === 'game_over',
      winner: winner === null ? null : winner === 'player' ? 0 : 1,
      placing: engine.ballInHand,
      scores: [sides.player.score, sides.cpu.score],
      last,
      balls: physics.balls.map(({ id, pos, potted }) => ({ id, x: pos.x, z: pos.z, potted })),
    };
  };
  return {
    state,
    trail: () => trail,
    snapshot: () => engine.snapshot(),
    async play(seat: number, data: unknown) {
      trail = [];
      const m = command.safeParse(data),
        before = state();
      if (
        !m.success ||
        before.turn !== seat ||
        before.over ||
        m.data.revision !== before.revision ||
        before.placing !== !!m.data.cuePos
      )
        return false;
      const { angle, power, spin, cuePos } = m.data,
        shot = { angle, power, spin };
      if (cuePos) {
        try {
          gamePhysics.placeCueBall(engine.table!, cuePos, engine.isBreak);
        } catch {
          return false;
        }
      }
      if (seat === 0) {
        if (cuePos) engine.placeCueBall(cuePos);
        engine.startCharging();
        engine.shoot(shot);
      } else {
        if (!choose) return false;
        const respond = choose;
        choose = undefined;
        respond({
          action: { kind: cuePos ? 'place-and-shot' : 'shot', shot, cuePos },
          validation: 'executable',
          score: null,
        });
        await Promise.resolve();
      }
      if (!engine.currentPlayback) throw Error('Simulation did not settle');
      trail = replay(engine.currentPlayback);
      engine.skipPlayback();
      if (state().revision !== before.revision + 1) throw Error('Unexpected rules state');
      return true;
    },
  };
}
