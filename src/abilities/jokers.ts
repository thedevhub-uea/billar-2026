/**
 * Joker catalogue (docs/08-modo-roguelike.md, section 7).
 *
 * Every joker is data: a tier, a price, tags and a list of effects. The rules that
 * interpret the effects live in ./joker-round.ts. Joker 6 is missing on purpose: the
 * design document has not defined its ability yet.
 */

/** Usefulness, from the one that decides games to the one that only helps a little. */
export type Tier = 'key' | 'solid' | 'minor';
export type BallGroup = 'eight' | 'even' | 'odd';

export type JokerEffect =
  /** Wins a round that was going to be lost. The joker is spent. */
  | { do: 'saveRound' }
  /** Takes the effects of another equipped joker, drawn with the seed every round. */
  | { do: 'copyJoker' }
  /** Balls hit by the cue ball change number, suit (solid/stripe) and gain a modifier. */
  | { do: 'transform' }
  /** Balls hit by the cue ball leave an optional copy, `max` times each. */
  | { do: 'duplicate'; max: number; chips: number }
  | { do: 'twinCue' }
  | { do: 'freeEight' }
  | { do: 'chipsOnPot'; ball: number; chips: number }
  /** `bounce` scales cushion restitution and `glide` scales rolling resistance. */
  | { do: 'ballPhysics'; group: BallGroup; bounce?: number; glide?: number }
  /** After a scoring shot, chance of winning the round: perBall × potted balls, up to max. */
  | { do: 'winChance'; perBall: number; max: number };

export interface Joker {
  id: string;
  name: string;
  text: string;
  rarity: 'normal' | 'legendary';
  tier: Tier;
  /** Casino chips. */
  price: number;
  /** Families used by the boss El Cable. */
  tags: readonly string[];
  effects: readonly JokerEffect[];
}

export const tiers: Record<Tier, { name: string; text: string }> = {
  key: { name: 'Decisivos', text: 'Salvan la partida o se amortizan solos.' },
  solid: { name: 'Sólidos', text: 'Ayudan en casi todas las rondas.' },
  minor: { name: 'De apoyo', text: 'Ayuda pequeña o dependiente del azar.' },
};

export const jokers: readonly Joker[] = [
  {
    id: 'duplicador',
    name: 'Duplicador',
    text: 'Cada bola que golpeas deja una copia, dos como máximo. Meterlas es opcional y da 1 ficha.',
    rarity: 'legendary',
    tier: 'key',
    price: 14,
    tags: ['duplicar'],
    effects: [{ do: 'duplicate', max: 2, chips: 1 }],
  },
  {
    id: 'bola-calavera',
    name: 'Bola Calavera',
    text: 'Si vas a perder la ronda, la ganas. Se gasta al usarse.',
    rarity: 'normal',
    tier: 'key',
    price: 12,
    tags: ['supervivencia'],
    effects: [{ do: 'saveRound' }],
  },
  {
    id: 'ocho-de-la-suerte',
    name: 'Ocho de la Suerte',
    text: 'Ganas 4 fichas al meter la bola negra.',
    rarity: 'normal',
    tier: 'key',
    price: 10,
    tags: ['bola-negra', 'fichas'],
    effects: [{ do: 'chipsOnPot', ball: 8, chips: 4 }],
  },
  {
    id: 'doble-blanca',
    name: 'Doble Blanca',
    text: 'Tiras con dos blancas a la vez. Si entra cualquiera de ellas, es falta.',
    rarity: 'normal',
    tier: 'solid',
    price: 8,
    tags: ['bola-blanca'],
    effects: [{ do: 'twinCue' }],
  },
  {
    id: 'ocho-libre',
    name: 'Ocho Libre',
    text: 'Puedes meter la bola negra en cualquier momento.',
    rarity: 'normal',
    tier: 'solid',
    price: 7,
    tags: ['bola-negra'],
    effects: [{ do: 'freeEight' }],
  },
  {
    id: 'imitador',
    name: 'Imitador',
    text: 'Copia en cada ronda otro comodín equipado, elegido al azar.',
    rarity: 'normal',
    tier: 'solid',
    price: 6,
    tags: ['copia'],
    effects: [{ do: 'copyJoker' }],
  },
  {
    id: 'par-e-impar',
    name: 'Par e Impar',
    text: 'Las bolas pares se deslizan más y las impares rebotan más.',
    rarity: 'normal',
    tier: 'minor',
    price: 4,
    tags: ['pares-impares', 'rebote'],
    effects: [
      { do: 'ballPhysics', group: 'even', glide: 0.6 },
      { do: 'ballPhysics', group: 'odd', bounce: 1.12 },
    ],
  },
  {
    id: 'golpe-de-suerte',
    name: 'Golpe de Suerte',
    text: 'Cada bola metida aumenta la probabilidad de ganar la ronda al instante, hasta un 5 %.',
    rarity: 'normal',
    tier: 'minor',
    price: 4,
    tags: ['azar'],
    effects: [{ do: 'winChance', perBall: 0.0025, max: 0.05 }],
  },
  {
    id: 'transmutador',
    name: 'Transmutador',
    text: 'Las bolas golpeadas cambian de número, pasan de lisa a rayada o al revés y ganan un modificador.',
    rarity: 'normal',
    tier: 'minor',
    price: 3,
    tags: ['transformar'],
    effects: [{ do: 'transform' }],
  },
  {
    id: 'ocho-saltarin',
    name: 'Ocho Saltarín',
    text: 'La bola negra rebota más en las bandas.',
    rarity: 'normal',
    tier: 'minor',
    price: 2,
    tags: ['bola-negra', 'rebote'],
    effects: [{ do: 'ballPhysics', group: 'eight', bounce: 1.15 }],
  },
];

/** Modifiers the Transmutador can add to a ball. They stack, one of each at most. */
export const modifiers = {
  elastic: { name: 'elástica', bounce: 1.12, glide: 1, chips: 0 },
  slick: { name: 'deslizante', bounce: 1, glide: 0.6, chips: 0 },
  golden: { name: 'dorada', bounce: 1, glide: 1, chips: 1 },
} as const;
export type Modifier = keyof typeof modifiers;

export function jokerById(id: string): Joker {
  const joker = jokers.find((item) => item.id === id);
  if (!joker) throw new Error(`Unknown joker: ${id}`);
  return joker;
}
