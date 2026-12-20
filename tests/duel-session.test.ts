import { PHYSICS_TICK_RATE } from '@shared';
import { it, expect, describe } from 'vitest';
import { deal, resolveAction, tableEngine, action } from '../src/adapters/ignite/duel-authority';
import { players, MatchSession } from '../src/match-session';
import { MemoryStore } from '../src/storage/key-value-store';
import { engineSnapshotSchema } from '../src/storage/save-schema';
import { duelDelta, applyDuelDelta } from '../src/adapters/ignite/duel-delta';
const shot = { angle: 0, power: 0.85, spin: { x: 0, y: 0 } };
const place = { x: -0.635, z: 0 };
const roster = players.parse({
  player: { name: 'Álex', color: 'mint' },
  cpu: { name: 'Sol', color: 'sky' },
});
describe('human seats', () => {
  it('reconstructs authoritative placements exactly, rejects mixed racks and falls back on layout changes', () => {
    const first = deal({ style: 'classic', variant: 'eight' }, 'original');
    const after = resolveAction(first, 0, { place }).game;
    const delta = duelDelta(first, after)!;
    expect(JSON.stringify(delta).length).toBeLessThan(JSON.stringify(after).length / 2);
    expect(applyDuelDelta(first, JSON.parse(JSON.stringify(delta)))).toEqual(after);
    expect(() => applyDuelDelta({ ...first, seed: 'other' }, delta)).toThrow();
    after.physics.table.width += 0.1;
    expect(duelDelta(first, after)).toBeUndefined();
  });
  it('isolates local saves and prevents a bot on restore', async () => {
    const game = tableEngine(),
      session = new MatchSession(game, new MemoryStore());
    session.configure(roster);
    game.startDuel('easy', 'local', 'eight', 'chaos');
    game.beginRound();
    session.play({ place });
    session.play({ shot });
    expect(session.canAct).toBe(false);
    game.skipPlayback();
    expect(session.locked).toBe(true);
    await session.close(false);
    const local = (await session.saved())!;
    expect(local.players).toEqual(roster);
    expect(local.game.turn).toBe('cpu');
    expect(engineSnapshotSchema.safeParse(local.game).success).toBe(false);
    session.configure(local.players);
    game.restore(local.game);
    expect(session.canAct).toBe(true);
    await session.close(true);
    expect(await session.saved()).toBeNull();
  });
  it.each(['eight', 'nine'])('plays complete %s chaos with full server events', (variant) => {
    let game = deal({ style: 'chaos', variant }, 'acceptance');
    const replica = tableEngine();

    for (let i = 0; i < 12; i++) {
      const seat = i % 2;
      if (game.ballInHand) game = resolveAction(game, seat, { place }).game;
      const result = resolveAction(game, seat, {
        shot: { ...shot, power: i ? 1 : 0.85, angle: i ? 1.32 : 0 },
      });
      expect(applyDuelDelta(game, duelDelta(game, result.game)!)).toEqual(result.game);
      replica.restore(game);
      replica.present(result.play!.shot, result.play!.events, result.game);
      if (i === 0) expect(result.duration).toBeGreaterThan(3000);
      expect(replica.currentPlayback!.endTick).toBe(result.game.physics.tick - game.physics.tick);
      replica.skipPlayback();
      game = result.game;
      expect(replica.snapshot()).toEqual(game);
    }

    expect(game.phase).toBe('game_over');
    expect(game.sides.cpu.shots).toBe(6);
  });
  it('preserves a four-second timeline fixture through its last event', () => {
    const ready = resolveAction(deal({ style: 'classic', variant: 'nine' }, 'fixture'), 0, {
      place,
    }).game;
    const game = tableEngine();
    const after = resolveAction(ready, 0, { shot }).game;
    game.restore(ready);
    game.present(shot, [{ type: 'shot_ended', tick: PHYSICS_TICK_RATE * 4 }], after);
    for (let i = 0; i < 15; i++) game.update(0.25);
    expect(game.phase).toBe('playback');
    game.update(0.25);
    expect(game.snapshot()).toEqual(after);
  });
  it('rejects invalid seats, placements, nonfinite values, extra fields and spoofed inputs', () => {
    const game = deal({ style: 'classic', variant: 'eight' }, 'start');
    for (const payload of [
      { place: { x: 0, z: 0 } },
      { place, score: 1 },
      { shot },
      { place, shot },
    ])
      expect(() => resolveAction(game, 0, payload)).toThrow();
    expect(() => resolveAction(game, 1, { place })).toThrow();
    for (const patch of [
      { spin: { x: 1, y: 1 } },
      { angle: NaN },
      { power: Infinity },
      { power: 1.1 },
      { winner: 1 },
    ]) {
      expect(action.safeParse({ shot: { ...shot, ...patch } }).success).toBe(false);
    }
    for (const name of ['', '<script>', 'x'.repeat(19), 'Sol', 'a\u202eb'])
      expect(players.safeParse({ ...roster, player: { ...roster.player, name } }).success).toBe(
        false,
      );
  });
});
