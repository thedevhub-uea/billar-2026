# T1-04 · Confeti y partículas

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H4 |
| Tamaño | M |
| Mentor | Responsable de T2-06 o T2-13 |
| Requisitos | RF-05, HU-13, RNF-08 |
| Asignado a | |

## ¿Qué vas a hacer?
Los efectos de celebración: lo que da la "dopamina" al jugador.

## Efectos
| Efecto | Cuándo |
|---|---|
| Onda de color en la tronera | Cada `ball_potted` |
| Número flotante "+150" | Cada bola embocada |
| Estela detrás de la bola | Durante la cámara lenta |
| Chispas | Doblete o más |
| **Confeti** a pantalla completa | Última bola de la mesa y Chaos Clear |
| Texto "¡Casi!" | `pocket_rattle` |

## Pasos guiados
1. Empieza por el **confeti en un canvas 2D** encima del juego. Es independiente de Three.js y más fácil. Cada papel es un objeto con posición, velocidad, rotación y color, y en cada frame se le aplica gravedad.
2. Haz los números flotantes con HTML y CSS: un `div` absoluto que sube y se desvanece.
3. Con tu mentor, haz la onda y las chispas dentro de Three.js (sprites o `Points`).
4. Usa los colores de la paleta de [dirección artística](../../../Pocket-Chaos-docs/pocket-chaos-docs/docs/07-direccion-artistica.md).
5. Respeta el ajuste de intensidad de efectos y `prefers-reduced-motion`: menos partículas o ninguna.

## Criterios de aceptación
- [ ] El confeti no baja los FPS por debajo de 55 en el equipo de referencia.
- [ ] Con los efectos desactivados, la información sigue llegando (por ejemplo, el número flotante se mantiene sin animación).
- [ ] Hay una página `/dev/fx` con botones para lanzar cada efecto.
