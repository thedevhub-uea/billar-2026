# T2-05 · Tests golden y determinismo

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H1 |
| Tamaño | M |
| Depende de | T2-03 (en paralelo con T2-04) |
| Requisitos | RNF-02, RNF-07, PHY-01…04 |
| Asignado a | |
| Revisor | |

## Objetivo
Garantizar que la física no se rompe sin que nadie se entere y que el mismo tiro da el mismo resultado.

## Entregables
- Herramienta `pnpm golden:update`, que guarda resultados aprobados en `physics/__golden__/*.json`.
- Al menos 20 casos golden: choque frontal, choque cortado, banda, esquina, tronera, retroceso, seguir, efecto lateral, saque, bolas pegadas, bola en la boca, etc.
- Test de independencia de FPS: el mismo tiro reproducido con un bucle de render a 30, 60 y 144 Hz da el mismo estado final.
- Test de repetición: misma semilla y entradas dan eventos idénticos.
- Script que ejecuta los golden en Chrome, Firefox y WebKit (Playwright) y **mide** la divergencia entre navegadores (solo informa, no falla).
- Benchmark: tiempo medio de `simulateShot` de un saque.

## Criterios de aceptación
- [ ] La CI falla si cambia un golden sin regenerarlo de forma explícita.
- [ ] Hay un informe en `docs/` con las divergencias medidas entre navegadores.
- [ ] `simulateShot` de un saque tarda menos de 20 ms en el equipo de referencia (la CPU lo necesita).
