# T2-11 · CPU en Web Worker

| Campo | Valor |
|---|---|
| Nivel | 2º (alta dificultad) |
| Hito | H3 |
| Tamaño | L |
| Depende de | T2-04, T2-05, T2-10 |
| Bloquea | T2-16 |
| Requisitos | RF-01, RF-27, RNF-04, HU-20 |
| Asignado a | Se recomienda pareja |
| Revisor | |

## Objetivo
Una CPU "honesta": usa la misma física y las mismas reglas que el jugador y no ve nada que el jugador no pueda ver.

## Algoritmo
1. Generar candidatos: para cada par bola legal × tronera, calcular la **bola fantasma**. Descartar los caminos obstruidos y los cortes de más de unos 80°.
2. Para cada candidato, probar 3–5 potencias y 2–3 efectos.
3. Simular con `simulateShot` y puntuar: falta (−), bola legal embocada (+), posición de la blanca para el siguiente tiro (+), puntos de combo en Duelo Chaos (+).
4. Refinar los 5 mejores con variaciones pequeñas.
5. Añadir error gaussiano con semilla según el nivel: Fácil σ = 3°, Normal 1,5°, Difícil 0,5° (orientativo).

## Entregables
- `ai/worker.ts` con un mensaje de petición y respuesta, cancelable, con límite de tiempo y de número de candidatos.
- Tiro de *fallback* legal si no hay ningún candidato.
- Colocación de la bola en mano para la CPU.
- Pequeña animación de "pensando" en la UI.
- Herramienta de prueba: CPU contra CPU durante N partidas, con estadísticas de victorias por nivel.

## Criterios de aceptación
- [ ] Decide en 2 s o menos en Difícil y la UI no se congela (medido).
- [ ] CPU Difícil gana a CPU Fácil en más del 80 % de 100 partidas.
- [ ] Si el Worker se cancela, el juego sigue con un tiro legal.
