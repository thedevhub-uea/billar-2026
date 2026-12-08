# T2-12 · Motor de puntuación

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H4 |
| Tamaño | M |
| Depende de | T2-02 (eventos), T2-04 |
| Bloquea | T2-13, T2-14, T2-22 |
| Mentor de | T1-08 (que escribe los casos de prueba) |
| Requisitos | RF-06, RF-07, RF-08, RF-09, RF-28, HU-08, HU-09, HU-10 |
| Asignado a | |
| Revisor | |

## Objetivo
`score(events, runState, modifiers) → { breakdown: ScoreBreakdown, newStreak }` exactamente como en [docs/04 §3.3](../../docs/04-reglas-y-diseno.md).

## Entregables
- Conteo de bandas por bola objeto, tope de 4 y solo si la bola entra.
- Racha de orden (+0,2, la bola de inicio no suma, persiste entre tiros, la falta la rompe) con desempate por tick y luego por número.
- Multiplicador simultáneo ×N.
- Chaos Clear (todas las restantes, al menos 3, ×3).
- Pila de modificadores con un **orden fijo** (bolas especiales → amuletos → cartas) mediante una interfaz `ScoreModifier`, para que T2-15 los registre.
- Redondeo solo al final.
- `ScoreBreakdown` completo para que la UI anime "puntos × multi".

## Criterios de aceptación
- [ ] Pasan todos los casos de T1-08.
- [ ] El caso 1,2,4,5,6 da los factores 1,0/1,2/1,0/1,2/1,4.
- [ ] Función pura y cobertura del 95 % o más.
