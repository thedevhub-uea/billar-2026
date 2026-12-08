# T2-20 · Rendimiento, calidad gráfica y PWA

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H8 |
| Tamaño | M |
| Depende de | T2-06 |
| Mentor de | T1-11 |
| Requisitos | RNF-03, RNF-10, RNF-11, RNF-19, RNF-20 |
| Asignado a | |
| Revisor | |

## Entregables
- Calidad automática: detecta el dispositivo, mide los FPS y baja la calidad por escalones (sombras → antialiasing → resolución).
- Recuperación ante la pérdida del contexto WebGL sin perder la partida.
- PWA: manifest, service worker con precarga de todos los assets e iconos de T1-12. Sin CDN en ejecución.
- Optimización: compresión de texturas, *code splitting* de menús y presupuesto de tamaño del bundle en CI.
- Medición documentada en 3 equipos del aula y 1 portátil antiguo.

## Criterios de aceptación
- [ ] Tras la primera carga, el juego funciona en modo avión.
- [ ] Primer frame jugable en 5 s o menos (Lighthouse o medición propia).
- [ ] Hay un informe de FPS por equipo y nivel de calidad en `docs/`.
