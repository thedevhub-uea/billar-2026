# T2-14 · Run: rondas, objetivos y economía

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H5 |
| Tamaño | L |
| Depende de | T2-12, T2-09 |
| Bloquea | T2-15, T2-17, T2-22 |
| Mentor de | T1-07, T1-09 |
| Requisitos | RF-23, RF-24, RF-25, RF-32, HU-14, HU-15, HU-19 |
| Asignado a | |
| Revisor | |

## Objetivo
El bucle roguelike de [docs/04 §3](../../docs/04-reglas-y-diseno.md) como lógica pura (`run/`) conectada al motor.

## Entregables
- `RunState` y las funciones `startRun(seed, difficulty)`, `startRound`, `applyShot(score)`, `endRound`, `generateShop`, `buy`, `reroll` y `chooseCard`.
- Tiros por mesa, objetivo por ronda (tabla en `run/config.ts`), victoria al alcanzar el objetivo y derrota sin tiros.
- Recarga de la mesa cuando queda vacía.
- Monedas: base, tiros sobrantes e interés. Precios por rareza. Sorteo de la tienda con coste creciente. Sin saldo negativo.
- Toda la aleatoriedad con el RNG de la run.
- Estadísticas de la run (mejor tiro, racha máxima, multi máximo, monedas ganadas) y récords locales por dificultad.

## Criterios de aceptación
- [ ] Una run completa de 20 rondas se puede jugar de principio a fin (con los jefes como placeholder).
- [ ] Con la misma semilla, la tienda y las cartas son idénticas.
- [ ] Hay tests de compra sin saldo, sorteo repetido y fin de run.
