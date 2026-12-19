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
    expect(game.state().revision).toBe(revision + 1);
  }
  expect(game.state().over).toBe(true);
  expect(await game.play(0, {})).toBe(false);
});
