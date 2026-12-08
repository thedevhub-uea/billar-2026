# T2-13 · Predicción y cámara lenta

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H4 |
| Tamaño | M |
| Depende de | T2-09, T2-12, T2-07 |
| Mentor de | T1-03, T1-04 |
| Requisitos | RF-17, HU-11, RF-30 |
| Asignado a | |
| Revisor | |

## Objetivo
Como el tiro ya está simulado antes de mostrarse (`simulating`), sabemos **cuándo** entrarán las bolas. Se programa la cámara lenta para que empiece justo antes.

## Entregables
- `effects/slowmoPlanner.ts`: dada la línea de tiempo de eventos y el `ScoreBreakdown` provisional, devuelve ventanas `{ desdeTick, hastaTick, factor, motivo }` según la tabla de [docs/04 §6](../../docs/04-reglas-y-diseno.md), con prioridad Chaos Clear > combo > última bola.
- Entrada y salida suaves (curva *ease*), con un máximo de 1,5 s reales por ventana.
- Emisión de eventos `slowmo` para la cámara cinemática (T2-07), el audio (T1-03) y las partículas (T1-04).
- Hit-stop opcional (40–80 ms) en la entrada, sin tocar la física.
- Respeta los ajustes (desactivado o reducido) y `prefers-reduced-motion`.

## Criterios de aceptación
- [ ] Doblete → 0,5× y triple → 0,3×, empezando antes de la primera entrada.
- [ ] El estado final es idéntico con la cámara lenta activada y desactivada (test).
- [ ] La puntuación no se calcula dos veces: se calcula en `evaluating` y la previsión solo sirve para planificar.
