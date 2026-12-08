# T2-10 · Reglas: bola 8, bola 9 y faltas

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H3 (bola 8) / H6 (bola 9) |
| Tamaño | M |
| Depende de | T2-04 |
| Bloquea | T2-11 |
| Requisitos | RF-01, RF-13, RF-27, HU-05, HU-20 |
| Asignado a | |
| Revisor | |

## Objetivo
Funciones puras `evaluate(stateAntes, ShotResult, contexto) → RuleResult` según [docs/04 §3.3 y §4](../../docs/04-reglas-y-diseno.md).

## Entregables
- Faltas comunes: blanca embocada, no tocar ninguna bola. En bola 9, tocar primero una que no sea la menor.
- Bola 8: asignación de lisas o rayadas, victoria con la 8 y derrota por meter la 8 antes de tiempo o junto con la blanca.
- Bola 9: victoria al embocar la 9 de forma legal (también en combinación).
- Turnos: se conserva el turno al embocar de forma legal; bola en mano tras una falta.
- Reglas de la Run (solitario): falta = pérdida de racha y bola en mano; la blanca embocada se reaparece.
- Tests con `ShotResult` construidos a mano (sin física real).

## Criterios de aceptación
- [ ] Cobertura de `rules/` del 90 % o más.
- [ ] Hay un test por cada fila de la tabla de faltas.
- [ ] Ninguna regla se aplica dos veces (test con eventos duplicados).
