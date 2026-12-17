import { describe, expect, it } from 'vitest';
import { JokerRound, type ShotSummary } from '../../src/abilities/joker-round';
import { jokers, tiers } from '../../src/abilities/jokers';
import { random } from '../../src/ignite/sim/table';

const round = (ids: string[], options: { seed?: number; balls?: number; luck?: number } = {}) =>
  new JokerRound({ balls: 5, ...options, random: random(options.seed), jokers: ids });
const shot = (values: Partial<ShotSummary> = {}): ShotSummary => ({
  hit: [],
  potted: [],
  scratch: false,
  ...values,
});
const plain = (r: JokerRound) => r.remaining.filter((b) => b.number !== 8).map((b) => b.slot);

describe('catalogue', () => {
  it('splits every joker into three priced tiers without overlaps', () => {
    expect(new Set(jokers.map((j) => j.id)).size).toBe(jokers.length);
    const prices = (Object.keys(tiers) as (keyof typeof tiers)[]).map((t) =>
      jokers.filter((j) => j.tier === t).map((j) => j.price),
    );
    expect(prices.map((p) => p.length)).toEqual([3, 3, 4]);
    expect(Math.min(...prices[0]!)).toBeGreaterThan(Math.max(...prices[1]!));
    expect(Math.min(...prices[1]!)).toBeGreaterThan(Math.max(...prices[2]!));
  });
});

describe('round without jokers', () => {
  it('gives an extra shot after a pot and loses after five empty turns', () => {
    const r = round([]);
    expect(r.endShot(shot({ potted: [plain(r)[0]!] })).extraShot).toBe(true);
    expect(r.shotsLeft).toBe(5);
    for (let i = 0; i < 4; i++) expect(r.endShot(shot()).status).toBe('playing');
    expect(r.endShot(shot()).status).toBe('lost');
    expect(() => r.endShot(shot())).toThrow();
  });
  it('returns the black ball when it is potted early', () => {
    const r = round([]);
    const out = r.endShot(shot({ potted: [8] }));
    expect(out).toMatchObject({ foul: 'early_eight', respot: [8], extraShot: false, chips: 0 });
    expect(r.shotsLeft).toBe(4);
  });
  it('wins when the black ball goes last, also inside one shot', () => {
    const r = round([]);
    expect(r.endShot(shot({ potted: [...plain(r), 8] })).status).toBe('won');
    const early = round([]);
    expect(early.endShot(shot({ potted: [8, ...plain(early)] })).status).toBe('playing');
  });
  it('spends the turn on a scratch but keeps the potted balls down', () => {
    const r = round([]);
    const out = r.endShot(shot({ potted: [plain(r)[0]!], scratch: true }));
    expect(out).toMatchObject({ foul: 'scratch', extraShot: false });
    expect([r.shotsLeft, r.remaining.length]).toEqual([4, 4]);
  });
  it('leaves the physics untouched', () => {
    const r = round([]);
    for (const b of r.remaining) expect(r.physics(b.slot)).toEqual({ bounce: 1, glide: 1 });
  });
});

describe('jokers', () => {
  it('Bola Calavera wins the round when the last turn is lost', () => {
    const r = round(['bola-calavera']);
    for (let i = 0; i < 4; i++)
      expect(r.endShot(shot())).toMatchObject({ status: 'playing', savedBy: null });
    expect(r.endShot(shot())).toMatchObject({ status: 'won', savedBy: 'bola-calavera' });
    expect(r.remaining).toHaveLength(5);
    expect(() => r.endShot(shot())).toThrow();
  });
  it('Imitador copies another joker and does nothing alone', () => {
    const r = round(['imitador', 'ocho-de-la-suerte']);
    expect(r.copied).toBe('ocho-de-la-suerte');
    expect(r.endShot(shot({ potted: [...plain(r), 8] })).chips).toBe(8);
    expect(round(['imitador']).copied).toBeNull();
  });
  it('Imitador and Bola Calavera spend only the first one equipped', () => {
    const lose = (ids: string[]) => {
      const r = round(ids);
      return Array.from({ length: 5 }, () => r.endShot(shot())).at(-1)!.savedBy;
    };
    expect(lose(['imitador', 'bola-calavera'])).toBe('imitador');
    expect(lose(['bola-calavera', 'imitador'])).toBe('bola-calavera');
  });
  it('Ocho Libre allows an early black ball and Ocho de la Suerte pays it once', () => {
    const r = round(['ocho-libre', 'ocho-de-la-suerte']);
    expect(r.endShot(shot({ potted: [8] }))).toMatchObject({
      foul: null,
      extraShot: true,
      chips: 4,
    });
    expect(r.endShot(shot({ potted: plain(r) })).status).toBe('won');
  });
  it('Ocho Saltarín and Par e Impar change the physics and combine', () => {
    const r = round(['par-e-impar', 'ocho-saltarin'], { balls: 13 });
    for (const { slot, number } of r.remaining) {
      const { bounce, glide } = r.physics(slot);
      expect(glide).toBe(number % 2 ? 1 : 0.6);
      expect(bounce).toBe(number === 8 ? 1.15 : number % 2 ? 1.12 : 1);
    }
  });
  it('Duplicador makes two optional copies at most, never of the black ball', () => {
    const r = round(['duplicador']);
    const slot = plain(r)[0]!;
    const made = [0, 1, 2].flatMap(() => r.endShot(shot({ hit: [slot, slot, 8] })).spawned);
    expect(made).toHaveLength(2);
    expect(r.remaining).toHaveLength(5);
    expect(r.balls.get(made[0]!.slot)!.number).toBe(slot);
    expect(r.endShot(shot({ potted: [made[0]!.slot] }))).toMatchObject({
      chips: 1,
      extraShot: true,
    });
    expect(r.endShot(shot({ potted: [...plain(r), 8] })).status).toBe('won');
  });
  it('Duplicador never runs out of slots nor takes the second cue ball', () => {
    const r = round(['duplicador', 'doble-blanca', 'imitador'], { balls: 13 });
    expect(r.twinSlot).not.toBeNull();
    expect(r.balls.has(r.twinSlot!)).toBe(false);
    for (let i = 0; i < 3; i++) r.endShot(shot({ hit: plain(r) }));
    expect(r.balls.size).toBe(14);
    expect(r.balls.has(r.twinSlot!)).toBe(false);
  });
  it('Transmutador changes suit and stacks different modifiers', () => {
    const r = round(['transmutador']);
    const slot = plain(r)[0]!;
    const before = r.balls.get(slot)!.number;
    r.endShot(shot({ hit: [slot, 8] }));
    const ball = r.balls.get(slot)!;
    expect(ball.number < 8).toBe(before > 8);
    expect(ball.modifiers).toHaveLength(1);
    expect(r.balls.get(8)!.number).toBe(8);
    for (let i = 0; i < 3; i++) r.endShot(shot({ hit: [slot] }));
    expect(new Set(ball.modifiers).size).toBe(3);
    expect(ball.modifiers).toHaveLength(3);
    expect(new Set([...r.balls.values()].map((b) => b.number)).size).toBe(5);
  });
  it('Golpe de Suerte wins within its cap, resets and needs a legal pot', () => {
    let wins = 0;
    for (let i = 0; i < 4000; i++) {
      const r = round(['golpe-de-suerte'], { seed: Math.imul(i, 2654435761), luck: 500 });
      const out = r.endShot(shot({ potted: [plain(r)[0]!] }));
      if (!out.lucky) continue;
      wins++;
      expect([out.status, r.luck]).toEqual(['won', 0]);
    }
    expect(wins / 4000).toBeGreaterThan(0.035);
    expect(wins / 4000).toBeLessThan(0.065);
    const r = round(['golpe-de-suerte'], { luck: 500 });
    expect(r.endShot(shot()).lucky).toBe(false);
    expect(r.luck).toBe(500);
  });
  it('repeats exactly with the same seed', () => {
    const play = () => {
      const r = round(jokers.map((j) => j.id));
      const log = [1, 2, 3].map(() => r.endShot(shot({ hit: plain(r) })));
      return JSON.stringify([r.copied, log, [...r.balls]]);
    };
    expect(play()).toBe(play());
  });
  it('survives every pair of jokers for a whole round', () => {
    for (const a of jokers)
      for (const b of jokers) {
        const r = round([a.id, b.id], { balls: 7 });
        for (let i = 0; i < 60 && r.status === 'playing'; i++) {
          const next = plain(r);
          r.endShot(shot({ hit: next, potted: i % 2 ? [next[0] ?? 8] : [] }));
        }
        expect(r.status).not.toBe('playing');
      }
  });
});
