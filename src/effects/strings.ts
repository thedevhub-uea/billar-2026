/**
 * Player-facing texts of the feedback layer, all in one place.
 * TODO(group 6): move them to the localization system when it exists.
 */
export const FEEDBACK_TEXTS = {
  streak: (n: number) => `×${n}`,
  almost: '¡Casi!',
  scratch: '⚠ Blanca dentro',
  combo: (n: number) => (n === 2 ? '¡Doblete!' : n === 3 ? '¡Triple!' : `¡Combo ×${n}!`),
  cleared: '¡Mesa limpia!',
  chaos: '¡CHAOS CLEAR!',
  foul: {
    scratch: '⚠ Falta: blanca dentro',
    no_contact: '⚠ Falta: sin tocar bola',
    wrong_ball_first: '⚠ Falta: bola equivocada',
    no_cushion_after_contact: '⚠ Falta: sin banda',
    ball_off_table: '⚠ Falta: bola fuera',
  },
} as const;
