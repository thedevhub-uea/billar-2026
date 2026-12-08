# T2-06 · Render Three.js: mesa y bolas

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H2 |
| Tamaño | L |
| Depende de | T2-02 (usa fixtures; no necesita la física terminada) |
| Bloquea | T2-07, T2-08, T2-09, T2-20 |
| Mentor de | T1-04, T1-05, T1-12 |
| Requisitos | RF-02, RF-05, RNF-03 |
| Asignado a | |
| Revisor | |

## Objetivo
Dibujar la mesa y las bolas a partir de un `PhysicsState`, con el estilo de la [dirección artística](../../../Pocket-Chaos-docs/pocket-chaos-docs/docs/07-direccion-artistica.md).

## Entregables
- `render/scene.ts`: una sola escena, renderer, tone mapping, entorno PMREM y luces con sombras suaves.
- Mesa construida **desde `TableGeometry`**: paño, bandas, madera y troneras. Lo que se ve tiene que coincidir con lo que colisiona.
- Bolas como esferas PBR con texturas de T1-05 (usar un placeholder mientras tanto). Rotación visual a partir de la velocidad (la física no tiene orientación).
- `render.sync(state, alpha)` para interpolar entre ticks.
- Taco visible en `aiming`, con animación de golpe.
- Ajuste de calidad (sombras, antialiasing, pixel ratio) en dos niveles: alto y bajo.

## Criterios de aceptación
- [ ] Al cargar un fixture se ve la mesa idéntica en la vista cenital y en la de perspectiva.
- [ ] Va a 60 FPS con 16 bolas en el equipo de referencia (calidad alta).
- [ ] La superposición de depuración de colisionadores coincide con la malla.
