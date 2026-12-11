/**
 * Player-facing texts of the graphics/shot part, all in one place.
 * TODO(group 6): move them to the localization system when it exists.
 */
export const SHOT_TEXTS = {
  hint: 'Mantén click para cargar, suelta para tirar · Click derecho: efecto',
  hintPlacing: 'Bola en mano: mueve el ratón y haz click para colocar la blanca',
  hintFine: 'Shift: apuntar con precisión',
  power: 'Fuerza',
  spinTitle: 'Efecto: elige dónde golpear la blanca',
  spinClose: 'Click fuera o Esc para cerrar',
  spinReset: 'Centro',
  spin: {
    none: 'Sin efecto',
    follow: 'Seguimiento',
    draw: 'Retroceso',
    left: 'Lateral izquierdo',
    right: 'Lateral derecho',
  },
  canvasLabel: 'Mesa de billar',
} as const;
