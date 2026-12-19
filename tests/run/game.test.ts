import { it, expect } from 'vitest';
import { GameEngine } from '../../src/engine/game-engine';
import { progression } from '../../src/run';
import { gamePhysics as physics } from '../../src/adapters/ignite/game-physics';
import { createGameRules } from '../../src/rules';
import { scoreShot } from '../../src/scoring';
import { createCpuPort } from '../../src/ai';
import { engineSnapshotSchema } from '../../src/storage/save-schema';
const game = () =>
  new GameEngine({
    ports: {
      physics,
      rules: createGameRules('loss'),
      run: progression,
      scoring: { score: scoreShot },
      cpu: createCpuPort(),
    },
  });
it('reloads a cleared table using IGNITE and persists the new rack and streak', () => {
  const engine = game();
  engine.startRun('reload');
  engine.beginRound();
  const g = engine.snapshot()!;
  g.phase = 'aiming';
  g.ballInHand = false;
  g.isBreak = false;
  for (const b of g.physics.balls) {
    b.potted = b.id > 1;
    b.pos = { x: 0, z: b.id ? -0.3 : 0.3 };
  }
  engine.restore(g);
  engine.startCharging();
  engine.shoot({ angle: -Math.PI / 2, power: 0.42, spin: { x: 0, y: 0 } });
  engine.skipPlayback();
  const restored = engineSnapshotSchema.parse(engine.snapshot());
  expect(restored.run).toMatchObject({ shotsLeft: 7, score: 100, streak: { last: 1, k: 0 } });
  expect(restored.physics).toEqual(physics.createRack('reload:1', 'run', 'eight'));
  expect(restored.sides.player.breakdown?.total).toBe(100);
});
it('retains the other streak when the CPU fouls and resolves a points tie', async () => {
  const engine = game();
  engine.startDuel('normal', 'tie', 'nine', 'chaos');
  const g = engine.snapshot()!;
  g.phase = 'cpu_turn';
  g.turn = 'cpu';
  g.isBreak = false;
  g.ballInHand = false;
  g.shotCount = 11;
  g.sides.player.shots = 6;
  g.sides.cpu.shots = 5;
  g.sides.player.streak = { last: 4, k: 3 };
  g.sides.cpu.streak = { last: 5, k: 2 };
  // A routed hit on 2 before 1 is illegal. Use the actual simulator on this line.
  for (const b of g.physics.balls) {
    b.potted = b.id > 2;
    b.pos = { x: b.id === 0 ? -0.5 : b.id === 1 ? 0.5 : 0, z: 0 };
  }
  engine.restore(g);
  await Promise.resolve();
  engine.skipPlayback();
  expect(engine.phase).toBe('game_over');
  expect(engine.winner).toBeNull();
  const saved = engineSnapshotSchema.parse(engine.snapshot());
  expect(saved.last?.foul).toBe('wrong_ball_first');
  expect(saved.sides.player.streak).toEqual({ last: 4, k: 3 });
  expect(saved.sides.cpu.streak).toEqual({ last: null, k: 0 });
});
