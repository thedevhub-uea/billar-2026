import { PHYSICS_TICK_RATE } from '@shared';
import { it, expect, describe } from 'vitest';
import { deal, resolveAction, tableEngine, action } from '../src/adapters/ignite/duel-authority';
import { players, MatchSession } from '../src/match-session';
import { MemoryStore } from '../src/storage/key-value-store';
import { engineSnapshotSchema } from '../src/storage/save-schema';
import { duelDelta, fieldDelta, applyDuelDelta } from '../src/adapters/ignite/duel-delta';
const shot = { angle: 0, power: 0.85, spin: { x: 0, y: 0 } };
const place = { x: -0.635, z: 0 };
const roster = players.parse({
  player: { name: 'Álex', color: 'mint' },
  cpu: { name: 'Sol', color: 'sky' },
});
describe('human seats', () => {
  it('keeps dense breaks within the transport budget without changing the result or timeline', () => {
    const rack = deal({ style: 'chaos', variant: 'eight' }, 'packed-break-142');
    const before = resolveAction(rack, 0, { place }).game;
    const local = tableEngine();
    local.restore(before);
    local.startCharging();
    local.shoot(shot);
    const original = local.currentPlayback!.result.events;
    expect(JSON.stringify(original).length).toBeGreaterThan(65536);
    local.skipPlayback();
    const result = resolveAction(before, 0, { shot });
    expect(result.game).toEqual(local.snapshot());
    expect(JSON.stringify(result).length).toBeLessThan(60000);
    const played = result.play!.events;
    expect(played.length).toBeLessThanOrEqual(480);
    expect(played.filter((e) => e.type === 'ball_potted' || e.type === 'shot_ended')).toEqual(
      original.filter((e) => e.type === 'ball_potted' || e.type === 'shot_ended'),
    );
    expect(played.every((e, i) => i === 0 || e.tick >= played[i - 1]!.tick)).toBe(true);
    const replica = tableEngine();
    replica.restore(before);
    replica.present(result.play!.shot, played, result.game);
    expect(replica.currentPlayback!.endTick).toBe(original.at(-1)!.tick);
    replica.skipPlayback();
    expect(replica.snapshot()).toEqual(local.snapshot());
  });
  it('gives ball in hand when the cue ball stops on the wood instead of refusing the shot', () => {
    const rack = deal({ style: 'classic', variant: 'nine' }, 'perched');
    const before = structuredClone(resolveAction(rack, 0, { place }).game);
    const at: Record<number, [number, number]> = {
      0: [-0.496, 0.3],
      1: [-1.109, 0.223],
      2: [0.561, 0.153],
      3: [0.837, -0.437],
      4: [-0.884, 0.459],
      6: [0.055, 0.17],
      9: [0.147, 0.466],
    };
    for (const b of before.physics.balls) {
      const [x, z] = at[b.id] ?? [0, 0];
      b.pos = { x, z };
      b.potted = !at[b.id];
    }
    before.isBreak = false;
    const { game } = resolveAction(before, 0, {
      shot: { angle: -2.2187276, power: 0.713965, spin: { x: 0.21, y: 0.2 } },
    });
    expect(game.last?.foul).toBe('ball_off_table');
    expect(game).toMatchObject({ phase: 'placing', turn: 'cpu' });
    expect(resolveAction(game, 1, { place }).game.phase).toBe('aiming');
  });
  it('reconstructs authoritative placements exactly, rejects mixed racks and falls back on layout changes', () => {
    const first = deal({ style: 'classic', variant: 'eight' }, 'original');
    const after = resolveAction(first, 0, { place }).game;
    const delta = duelDelta(first, after)!;
    expect(JSON.stringify(delta).length).toBeLessThan(JSON.stringify(after).length / 2);
    expect(applyDuelDelta(first, JSON.parse(JSON.stringify(delta)))).toEqual(after);
    const fields = fieldDelta(first, after)!;
    expect(JSON.stringify(fields).length).toBeLessThan(JSON.stringify(delta).length);
    expect(fields.sides).toBeUndefined();
    expect(applyDuelDelta(first, JSON.parse(JSON.stringify(fields)))).toEqual(after);
    expect(() => applyDuelDelta({ ...first, seed: 'other' }, fields)).toThrow();
    expect(() => applyDuelDelta({ ...first, seed: 'other' }, delta)).toThrow();
    // A merge keeps old fields, so a removed one has to travel in a full snapshot.
    const previous = { ...first, retired: 1 };
    expect(fieldDelta(previous, after)).toBeUndefined();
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
      expect(
        applyDuelDelta(game, JSON.parse(JSON.stringify(fieldDelta(game, result.game)))),
      ).toEqual(result.game);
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
