import { Checkpoint } from '../../src/ignite/sdk/authority';
import { validateDuel } from '../../src/adapters/ignite/online';
import { it, expect } from 'vitest';
import { onlineDuel } from '../../src/adapters/ignite/online';
it('authorizes seats, rejects forged shots, resolves 12 turns and freezes results', async () => {
  const game = onlineDuel('duel-test');
  for (let revision = 0; revision < 12; revision++) {
    const seat = revision % 2;
    const shot = {
      revision,
      angle: 0,
      power: revision === 0 ? 0.85 : 0.22,
      spin: { x: 0, y: 0 },
      ...(game.state().placing && { cuePos: { x: -0.8, z: 0 } }),
    };
    expect(await game.play(1 - seat, shot)).toBe(false);
    expect(await game.play(seat, { ...shot, power: 20 })).toBe(false);
    expect(await game.play(seat, { ...shot, score: 999 })).toBe(false);
    expect(await game.play(seat, { ...shot, revision: revision - 1 })).toBe(false);
    let played = await game.play(seat, shot);
    for (const z of [0.2, -0.2, 0.4])
      if (!played) played = await game.play(seat, { ...shot, cuePos: { x: -0.9, z } });
    expect(played).toBe(true);
    expect(game.trail().length).toBeGreaterThan(1);
    expect(game.trail().length).toBeLessThanOrEqual(91);
    expect(JSON.stringify(game.trail()).length).toBeLessThan(32768);
    expect(game.state().revision).toBe(revision + 1);
  }
  expect(game.state().over).toBe(true);
  expect(await game.play(0, {})).toBe(false);
});
it('restores a validated second seat from a versioned checkpoint, without a session bearer', async () => {
  const game = onlineDuel('saved');
  let text: string | undefined;
  const storage = {
    read: () => text,
    replace: (s: string) => {
      text = s;
    },
  };
  const file = new Checkpoint(storage, 1, validateDuel);
  expect(file.read()).toBeUndefined();
  expect(
    await game.play(0, {
      revision: 0,
      angle: 0,
      power: 0.65,
      spin: { x: 0, y: 0 },
      cuePos: { x: -0.8, z: 0 },
    }),
  ).toBe(true);
  file.write(validateDuel(game.snapshot()));
  const restored = onlineDuel('ignore', file.read());
  expect(restored.state()).toEqual(game.state());
  expect(text).not.toContain('ticket');
  const v2 = new Checkpoint(storage, 2, validateDuel, (payload) => payload);
  expect(v2.read()?.turn).toBe('cpu');
  text = '{"version":3,"payload":{}}';
  expect(() => file.read()).toThrow();
  expect(() => validateDuel({})).toThrow();
});
