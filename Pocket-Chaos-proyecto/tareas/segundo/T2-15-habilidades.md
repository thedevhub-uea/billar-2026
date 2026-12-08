# T2-15 · Motor de habilidades (bolas especiales, amuletos y cartas)

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H5 |
| Tamaño | L |
| Depende de | T2-14, T1-06 (catálogo en datos) |
| Bloquea | T2-16 |
| Mentor de | T1-06 |
| Requisitos | RF-10, RF-11, RF-12, HU-15, HU-16, HU-17 |
| Asignado a | Se recomienda pareja |
| Revisor | |

## Objetivo
Un sistema **data-driven** en el que añadir una habilidad nueva sea escribir una entrada en el catálogo y, si hace falta, un *handler* pequeño.

## Entregables
- Tres tipos de efecto:
  1. **Modificador de puntuación** (`ScoreModifier`, se engancha en T2-12).
  2. **Modificador de física** (Fantasma, Congelada, Explosiva, Imán y Tronera gigante): parámetros o hooks en `physics/` sin romper el determinismo, y **aplicados también en la predicción y la CPU**.
  3. **Modificador de run** (Temporal, Reloj, Tiro extra, Dorada, Moneda antigua, Segundo intento).
- Cada entrada del [catálogo de docs/04 §7](../../docs/04-reglas-y-diseno.md) implementada y con un test.
- Desbloqueo de amuletos por logros (contadores persistentes) y equipamiento en 3 ranuras.
- Tienda permanente de **Fichas** (desbloquear amuletos y cosméticos), con su lógica pura; la UI la hace T1-07.
- "Segundo intento": *snapshot* completo (mesa, puntuación, racha y monedas) antes de cada tiro.

## Criterios de aceptación
- [ ] Añadir una carta solo de puntuación no requiere tocar el motor (se demuestra en el PR).
- [ ] La Fantasma atraviesa solo su primera colisión con otra bola (test de física).
- [ ] La CPU predice bien los tiros con bolas especiales presentes.
