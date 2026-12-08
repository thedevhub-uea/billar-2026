# T2-22 · Simulador de equilibrio

| Campo | Valor |
|---|---|
| Nivel | 2º (ideal para quien domina IA y datos) |
| Hito | H5–H6 |
| Tamaño | M |
| Depende de | T2-12, T2-14 (T2-11 para jugadores bot) |
| Requisitos | D-07 |
| Asignado a | |
| Revisor | |

## Contexto
Los multiplicadores se multiplican entre sí y la curva de objetivos llega a 45 000. Sin datos, el juego será trivial o imposible. Esta tarea pone números a la diversión.

## Entregables
- Script en Node (sin interfaz) que juega N runs con un bot basado en la CPU a distintos niveles y con distintas estrategias de tienda (aleatoria, codiciosa, centrada en la racha…).
- Métricas: % de runs que llegan a cada ronda, distribución de puntos por tiro, frecuencia de dobletes, triples y Chaos Clear, monedas por ronda y habilidades más elegidas en las runs ganadas.
- Informe con gráficos (notebook o HTML) y una **propuesta de valores** para `run/config.ts`.
- Objetivo de diseño orientativo: el bot normal llega a la R5 en el 70 % de las runs, a la R10 en el 35 % y gana en el 5–10 %.

## Criterios de aceptación
- [ ] 10 000 runs simuladas en menos de 10 minutos (paralelizar con Workers o con `worker_threads`).
- [ ] Hay un PR con la nueva configuración y su justificación con datos.
- [ ] Se detecta y documenta al menos una combinación de habilidades "rota".
