/**
 * Phases of a game, as described in docs/05-arquitectura-y-contratos.md (section 5):
 *
 * menu → round_intro → placing → aiming → charging → simulating → playback → evaluating
 *      → (aiming | cpu_turn | round_end) → reward → shop → round_intro
 *
 * `game_over` is reached when a round is lost (run mode) or a duel finishes.
 */
export const PHASES = [
  'menu',
  'round_intro',
  'placing',
  'aiming',
  'charging',
  'simulating',
  'playback',
  'evaluating',
  'cpu_turn',
  'round_end',
  'reward',
  'shop',
  'game_over',
] as const;

export type GamePhase = (typeof PHASES)[number];

/** Allowed transitions. The engine refuses anything not listed here. */
export const PHASE_TRANSITIONS: Readonly<Record<GamePhase, readonly GamePhase[]>> = {
  menu: ['round_intro'],
  round_intro: ['placing', 'aiming', 'menu'],
  placing: ['aiming', 'menu'],
  aiming: ['charging', 'placing', 'menu'],
  charging: ['aiming', 'simulating', 'menu'],
  simulating: ['playback'],
  playback: ['evaluating'],
  evaluating: ['aiming', 'placing', 'cpu_turn', 'round_end', 'game_over'],
  cpu_turn: ['simulating', 'menu'],
  round_end: ['reward', 'game_over'],
  reward: ['shop'],
  shop: ['round_intro', 'menu'],
  game_over: ['menu'],
};

/**
 * Phases where a save can be resumed safely. If the page is reloaded mid-shot
 * (charging, simulating, playback, evaluating), the game resumes from the last of these:
 * nothing is saved until the shot has been evaluated, so the shot is simply not counted.
 */
export const RESUMABLE_PHASES: readonly GamePhase[] = [
  'round_intro',
  'placing',
  'aiming',
  'cpu_turn',
  'round_end',
  'reward',
  'shop',
  'game_over',
];

export function isResumablePhase(phase: GamePhase): boolean {
  return RESUMABLE_PHASES.includes(phase);
}
