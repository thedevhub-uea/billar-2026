# T2-03 · Física: integrador y modelo de bola

| Campo | Valor |
|---|---|
| Nivel | 2º (alta dificultad) |
| Hito | H1 |
| Tamaño | L |
| Depende de | T2-02 |
| Bloquea | T2-04, T2-05, T2-09 |
| Requisitos | RF-03, RNF-02, HU-02, HU-06 |
| Asignado a | |
| Revisor | |

## Contexto
La física es el corazón del juego. Si el tiro no se siente bien, nada más importa. Este módulo es **TS puro**: sin DOM ni Three.js.

## Objetivo
Simular el movimiento de las bolas en el plano de la mesa con paso fijo, con deslizamiento → rodadura, retroceso, seguir y efecto lateral.

## Entregables
- `physics/step.ts`: `step(state, dt) → state` con paso fijo de 1/120 s y subpasos adaptativos (desplazamiento máximo de 0,1R por subpaso, mínimo 4).
- Modelo de bola `v`, `r` y `sw` (ver el estudio técnico §3.2): fricción de deslizamiento (frena la diferencia v−r), fricción de rodadura, decaimiento de `sw` y parada por umbral.
- `applyShot(state, ShotInput)`: velocidad y spin iniciales según potencia y punto de impacto.
- `simulateShot(state, input, maxTicks) → ShotResult`: simula hasta que todo se para y devuelve los eventos.
- Parámetros en `physics/params.ts`, con valores iniciales documentados (unidades SI).
- Un **visor de depuración** mínimo (canvas 2D) para ver la simulación sin Three.js.

## Criterios de aceptación
- [ ] Una bola lanzada sola desliza, luego rueda y se para en una distancia creíble (unos 2–4 mesas a potencia máxima; calibrar).
- [ ] Con retroceso, tras un choque frontal la blanca vuelve (en combinación con T2-04).
- [ ] No aparecen NaN ni velocidades infinitas en 10 000 tiros aleatorios (test de propiedades).
- [ ] `simulateShot` es puro: no modifica el estado de entrada.

## Recursos
- Estudio técnico: `Pocket-Chaos-docs/.../research/01-billar-3d-web-tecnicas.md`.
- Física del billar: busca "billiard ball sliding rolling friction model".

## Consejos de IA
Pide a la IA la derivación de las ecuaciones y compruébala con un caso a mano. **Escribe tú los tests antes de pedir el código.**
