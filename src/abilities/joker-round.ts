/**
 * Applies the equipped jokers to one roguelike round (docs/08-modo-roguelike.md, 3 and 7).
 *
 * Pure: all randomness comes from `options.random`, so a seeded generator makes the round
 * repeatable. It receives what happened in each shot and answers what must change
 * on the table. It never moves a ball itself.
 *
 * A ball is identified by its slot (the physics ID, which never changes) and shows a
 * number, which the Transmutador can change. Copies show the number of their original.
 */
import { jokerById, modifiers, type Joker, type JokerEffect, type Modifier } from './jokers';

export const SHOTS_PER_ROUND = 5;
const EIGHT = 8;
const SLOTS = Array.from({ length: 15 }, (_, i) => i + 1);

export interface RoundBall {
  slot: number;
  number: number;
  modifiers: Modifier[];
  potted: boolean;
  /** Slot of the original when this ball is a copy. */
  copyOf?: number;
  copies: number;
}

export interface ShotSummary {
  /** Slots touched by a cue ball. */
  hit: readonly number[];
  /** Slots potted, in order. */
  potted: readonly number[];
  /** Slots that left the table. */
  offTable?: readonly number[];
  /** A cue ball was potted or left the table. */
  scratch: boolean;
}

export type RoundStatus = 'playing' | 'won' | 'lost';
export type Foul = 'scratch' | 'off_table' | 'early_eight';

export interface ShotOutcome {
  status: RoundStatus;
  foul: Foul | null;
  extraShot: boolean;
  chips: number;
  /** Slots that must return to the table. */
  respot: number[];
  /** Copies that must appear next to their original. */
  spawned: { slot: number; from: number }[];
  transformed: number[];
  /** Golpe de Suerte won the round. */
  lucky: boolean;
  /** ID of the joker spent to win a round that was lost. */
  savedBy: string | null;
}

export interface RoundOptions {
  /** Seeded generator, 0 inclusive to 1 exclusive. */
  random: () => number;
  jokers: readonly string[];
  /** Object balls on the table. The black one is always included. */
  balls: number;
  /** Golpe de Suerte counter carried over from previous rounds. */
  luck?: number;
}

interface Source {
  joker: Joker;
  effects: readonly JokerEffect[];
}
type EffectOf<K extends JokerEffect['do']> = Extract<JokerEffect, { do: K }>;

export class JokerRound {
  readonly balls = new Map<number, RoundBall>();
  /** Slot of the second cue ball, if Doble Blanca is active. */
  readonly twinSlot: number | null;
  /** Joker the Imitador is copying this round. */
  readonly copied: string | null;
  status: RoundStatus = 'playing';
  shotsLeft = SHOTS_PER_ROUND;
  luck: number;
  private readonly random: () => number;
  private readonly rack: number[];
  private readonly sources: Source[];

  constructor(options: RoundOptions) {
    if (options.balls < 1 || options.balls > 13) throw new Error('A round has 1 to 13 balls');
    this.random = options.random;
    this.luck = options.luck ?? 0;

    const pool = SLOTS.filter((n) => n !== EIGHT);
    this.rack = [EIGHT];
    while (this.rack.length < options.balls)
      this.rack.push(...pool.splice(Math.floor(this.random() * pool.length), 1));

    const equipped = [...new Set(options.jokers)].map(jokerById);
    const copyable = equipped.filter((j) => !j.effects.some((e) => e.do === 'copyJoker'));
    const target =
      copyable.length < equipped.length && copyable.length ? this.pick(copyable) : null;
    this.copied = target?.id ?? null;
    this.sources = equipped.map((joker) => ({
      joker,
      effects: copyable.includes(joker) ? joker.effects : (target?.effects ?? []),
    }));

    this.layOut();
    this.twinSlot = this.effects('twinCue').length ? this.freeSlot(null) : null;
  }

  /** Balls that must still be potted. Copies are optional. */
  get remaining(): RoundBall[] {
    return [...this.balls.values()].filter((b) => !b.potted && b.copyOf === undefined);
  }

  /** Cushion and rolling multipliers for a ball. 1 leaves the physics untouched. */
  physics(slot: number): { bounce: number; glide: number } {
    const result = { bounce: 1, glide: 1 };
    const ball = this.balls.get(slot);
    if (!ball) return result;
    const { number } = ball;
    for (const effect of this.effects('ballPhysics')) {
      const matches =
        effect.group === 'eight'
          ? number === EIGHT
          : (number % 2 === 0) === (effect.group === 'even');
      if (!matches) continue;
      result.bounce *= effect.bounce ?? 1;
      result.glide *= effect.glide ?? 1;
    }
    for (const id of ball.modifiers) {
      result.bounce *= modifiers[id].bounce;
      result.glide *= modifiers[id].glide;
    }
    return result;
  }

  endShot(shot: ShotSummary): ShotOutcome {
    if (this.status !== 'playing') throw new Error('The round is over');
    const out: ShotOutcome = {
      status: 'playing',
      foul: null,
      extraShot: false,
      chips: 0,
      respot: [],
      spawned: [],
      transformed: [],
      lucky: false,
      savedBy: null,
    };
    if (shot.offTable?.length) {
      out.foul = 'off_table';
      // A copy is optional, so it is simply gone. The rest come back.
      for (const slot of shot.offTable) {
        if (this.balls.get(slot)?.copyOf !== undefined) this.balls.delete(slot);
        else out.respot.push(slot);
      }
    }
    if (shot.scratch) out.foul = 'scratch';

    let scored = 0;
    for (const slot of shot.potted) {
      const ball = this.balls.get(slot);
      if (!ball || ball.potted) continue;
      const early = ball.number === EIGHT && this.remaining.some((b) => b !== ball);
      if (early && !this.effects('freeEight').length) {
        out.foul ??= 'early_eight';
        out.respot.push(slot);
        continue;
      }
      ball.potted = true;
      scored++;
      out.chips += this.chipsFor(ball);
    }

    // A foul ends the turn, but balls potted in it stay down.
    out.extraShot = scored > 0 && !out.foul;
    if (!this.remaining.length) this.status = 'won';
    else if (this.tryLuck(scored, out.extraShot)) {
      out.lucky = true;
      this.status = 'won';
    } else if (!out.extraShot && --this.shotsLeft === 0) {
      const saver = this.sources.find((s) => s.effects.some((e) => e.do === 'saveRound'));
      out.savedBy = saver?.joker.id ?? null;
      this.status = saver ? 'won' : 'lost';
    }
    if (this.status === 'playing') this.applyHits(shot.hit, out);
    out.status = this.status;
    return out;
  }

  private effects<K extends JokerEffect['do']>(kind: K): EffectOf<K>[] {
    return this.sources.flatMap((s) => s.effects.filter((e): e is EffectOf<K> => e.do === kind));
  }

  private pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.random() * items.length)]!;
  }

  private layOut(): void {
    this.balls.clear();
    for (const slot of this.rack)
      this.balls.set(slot, { slot, number: slot, modifiers: [], potted: false, copies: 0 });
  }

  private freeSlot(reserved: number | null): number | null {
    return SLOTS.find((slot) => slot !== reserved && !this.balls.has(slot)) ?? null;
  }

  private chipsFor(ball: RoundBall): number {
    let chips = 0;
    for (const effect of this.effects('chipsOnPot'))
      if (effect.ball === ball.number) chips += effect.chips;
    if (ball.copyOf !== undefined)
      for (const effect of this.effects('duplicate')) chips += effect.chips;
    for (const id of ball.modifiers) chips += modifiers[id].chips;
    return chips;
  }

  private tryLuck(scored: number, legal: boolean): boolean {
    const chances = this.effects('winChance');
    if (!chances.length || !scored) return false;
    this.luck += scored;
    if (!legal) return false;
    for (const { perBall, max } of chances)
      if (this.random() < Math.min(max, perBall * this.luck)) {
        this.luck = 0;
        return true;
      }
    return false;
  }

  /** Transmutador and Duplicador act in equipment order on every ball the cue ball hit. */
  private applyHits(hit: readonly number[], out: ShotOutcome): void {
    for (const slot of new Set(hit)) {
      const ball = this.balls.get(slot);
      if (!ball || ball.potted || ball.number === EIGHT) continue;
      let limit = 0;
      for (const source of this.sources)
        for (const effect of source.effects) {
          if (effect.do === 'transform') {
            this.transform(ball);
            out.transformed.push(slot);
          }
          if (effect.do === 'duplicate' && ball.copyOf === undefined) {
            limit += effect.max;
            const free = this.freeSlot(this.twinSlot);
            if (ball.copies >= limit || free === null) continue;
            ball.copies++;
            this.balls.set(free, {
              slot: free,
              number: ball.number,
              modifiers: [...ball.modifiers],
              potted: false,
              copyOf: slot,
              copies: 0,
            });
            out.spawned.push({ slot: free, from: slot });
          }
        }
    }
    out.transformed = [...new Set(out.transformed)];
  }

  private transform(ball: RoundBall): void {
    const used = new Set([...this.balls.values()].map((b) => b.number));
    const otherSuit = SLOTS.filter(
      (n) => n !== EIGHT && n < EIGHT !== ball.number < EIGHT && !used.has(n),
    );
    if (otherSuit.length) ball.number = this.pick(otherSuit);
    const missing = (Object.keys(modifiers) as Modifier[]).filter(
      (id) => !ball.modifiers.includes(id),
    );
    if (missing.length) ball.modifiers.push(this.pick(missing));
  }
}
