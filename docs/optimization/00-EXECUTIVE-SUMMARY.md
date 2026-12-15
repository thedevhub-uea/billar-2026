# Pocket Chaos · Auditoría del motor gráfico

**15 de diciembre de 2026 · Fase de análisis · [9412be0](https://github.com/thedevhub-uea/billar-2026/commit/9412be008959870ce24d5ed6cbade7ae259dc59f)**

La primera inversión recomendada es corregir la entrega de las filas del paño a WebGL donde se reproduzcan los picos, proteger la física al cambiar calidad y reducir la pausa al disparar. La siguiente es evitar la planificación y el envío de cintas que apenas cambian la imagen. Conviene conservar las fibras individuales para inspección, contactos visibles y fotografía.

| Pregunta | Respuesta obtenida | Decisión |
|---|---|---|
| ¿Qué limita hoy la rotura? | En Firefox de Playwright se aislaron paradas en llamadas de textura. En el control de 105 imágenes la mediana de la vista fue 520 ms y con vistas acotadas 7 ms, con hashes finales idénticos. En Chrome fue 3,5 y 3,6 ms. | Repetir en Firefox estable e integrar solo si la mejora se reproduce con la API pública. |
| ¿Por qué puede saltar un tiro incluso sin fibras? | El motor calcula el resultado completo en una llamada. Medianas de 21 ms en rotura y 34,1 con giro. | Medir partición cooperativa y Worker conservando el resultado. |
| ¿Necesita toda la mesa cintas reales? | A 1280 × 720, la vista orbital envió 177.240. Al retirarlas cambiaron 22 píxeles por encima de dos códigos de luma. En macro fueron 842.849. | LOD por proyección con presupuesto por imagen. Conservar macro. |
| ¿Ayuda cachear? | En pausa exacta la CPU de vista pasó de 3,0 a 1,2 ms en el prototipo. El intervalo mediano siguió cerca de 7 ms. | Cachear con invalidación comprobable. No prometer más FPS. |
| ¿Cuántas partículas caben? | En la RTX 3060 Ti, 100k puntos de 4 px ocuparon 0,171 ms medianos de región GPU y a 32 px 1,731 ms. | Presupuestar cobertura, mezcla y complejidad por familia. Validar activos definitivos antes de fijar máximos. |
| ¿Qué significa el ensayo de miles de millones? | Reproducida la contabilidad de 1.482.384.097 candidatas y 1.271 tandas. Tres imágenes en C tardaron 8,97–9,33 s hasta el último envío. | Mantener Unrestricted solo para investigación. |

![Contacto con cintas, material sin cintas y diferencia amplificada](evidence/contact.webp)

En esta vista de contacto la silueta de la bola apenas cambia. El relieve, la densidad y el contraste de la zona inferior sí dependen de la geometría. El panel derecho amplifica la diferencia. [Comparación completa](10-TESTING-AND-ACCEPTANCE.md).

**Alcance de los resultados.** En el equipo C, Chrome y Edge headless cumplieron holgadamente el intervalo de 60 Hz en las ventanas ordinarias. Existen picos, perfiles y navegadores que no lo cumplen. No se verificó la presentación física a 120 Hz, ni el rendimiento de los equipos A, B y D en este commit. Ninguna mejora se ha aplicado al producto.

## Índice de lectura

| Para decidir sobre | Documento |
|---|---|
| Entradas, dependencias y autoridad | [01 · Arquitectura actual](01-CURRENT-ARCHITECTURE.md) |
| Equipos, comandos y resultados | [02 · Línea base](02-BASELINE-BENCHMARKS.md) |
| Prioridad, causalidad y pruebas A/B | [03 · Cuellos de botella](03-BOTTLENECK-ANALYSIS.md) |
| Fibras, microrelieve, campo y LOD | [04 · Representación textil](04-TEXTILE-RENDERING.md) |
| Eventos, simulación y saturación | [05 · VFX y partículas](05-VFX-AND-PARTICLES.md) |
| Inventario, luces, buffers y composición | [06 · Renderizado](06-RENDERING-OPTIMIZATION.md) |
| Límites temporales y compatibilidad | [07 · Calidad adaptativa](07-ADAPTIVE-QUALITY.md) |
| Tecnología y opciones descartadas | [08 · Alternativas](08-ALTERNATIVES-AND-TRADEOFFS.md) |
| Cambios futuros y reversión | [09 · Hoja de ruta](09-IMPLEMENTATION-ROADMAP.md) |
| Escenarios, capturas y criterios | [10 · Validación](10-TESTING-AND-ACCEPTANCE.md) |
| Resoluciones propuestas | [11 · Decisiones](11-ARCHITECTURAL-DECISIONS.md) |
| Qué se hizo y qué sigue abierto | [12 · Cierre de la auditoría inicial](12-FINAL-AUDIT.md) |

[Resultados en CSV](evidence/summary.csv) · [Mediciones y capturas](evidence/) · [Laboratorio aislado](lab/)
