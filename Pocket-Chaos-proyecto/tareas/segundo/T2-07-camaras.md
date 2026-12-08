# T2-07 · Cámaras 2D/3D y transición

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H2 |
| Tamaño | M |
| Depende de | T2-06 |
| Requisitos | RF-02, HU-03, RF-17 |
| Asignado a | |
| Revisor | |

## Entregables
- Cámara ortográfica cenital (2D) y cámara en perspectiva orbital (3D) que sigue la dirección de apuntado.
- Cambio con una tecla (`V`) y un botón, con transición suave de 0,4 s o menos, sin tocar el estado.
- Cámara **cinemática** para combos: un acercamiento a la tronera prevista. La activa T2-13 por evento `slowmo`.
- Opción "mantener vista 2D siempre", sin cámara cinemática (accesibilidad).
- Ajuste a cualquier tamaño de ventana (resize).

## Criterios de aceptación
- [ ] Cambiar de vista durante `playback` no altera la simulación.
- [ ] En 2D se ve la mesa entera en 16:9 y 4:3.
- [ ] La cámara cinemática nunca pierde de vista la bola que entra.
