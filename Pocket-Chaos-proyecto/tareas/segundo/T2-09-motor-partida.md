# T2-09 · Motor de partida: estados y bucle

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H2 |
| Tamaño | M |
| Depende de | T2-03, T2-06 |
| Bloquea | T2-13, T2-14 |
| Mentor de | T1-01, T1-02, T1-10 |
| Requisitos | RF-03, RNF-02 |
| Asignado a | |
| Revisor | |

## Objetivo
Orquestar el juego: la máquina de estados de [docs/05 §5](../../docs/05-arquitectura-y-contratos.md), el bucle con acumulador y la conexión entre física, render, UI y bus.

## Entregables
- `engine/stateMachine.ts` con transiciones explícitas y probadas (se recomienda una tabla de transiciones o XState).
- `engine/loop.ts`: `requestAnimationFrame`, acumulador de tiempo, `timeScale` (para la cámara lenta) y pausa cuando la pestaña está oculta.
- Flujo de tiro: `simulating` llama a `simulateShot` sobre una copia, y `playback` reproduce los estados por tick y emite los eventos en su tick.
- Puente React ↔ motor: un store (Zustand o similar) con los datos del HUD, de solo lectura para la UI.
- Partida mínima: "práctica libre" en la que se tira sin reglas.

## Criterios de aceptación
- [ ] H2 jugable: se tira en 2D/3D y las bolas se mueven y entran.
- [ ] Las transiciones inválidas lanzan error en desarrollo y se registran en producción.
- [ ] Con `timeScale = 0,25` la reproducción va más lenta y el estado final es idéntico.
