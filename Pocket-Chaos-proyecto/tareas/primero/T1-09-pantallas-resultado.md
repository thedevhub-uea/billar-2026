# T1-09 · Pantallas de victoria, derrota y resumen

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H5 |
| Tamaño | S |
| Mentor | Responsable de T2-14 |
| Requisitos | RF-32, HU-19 |
| Asignado a | |

## Pantallas
- **Ronda ganada:** puntos conseguidos frente al objetivo, monedas desglosadas (base + tiros sobrantes + interés) que van sumándose una a una.
- **Run perdida o ganada:** ronda alcanzada, mejor tiro, racha máxima, multi máximo, Chaos Clear conseguidos, Fichas ganadas, aviso de récord personal y botones "Otra run" y "Menú".
- **Chaos Clear:** el letrero grande "CHAOS CLEAR!" que acompaña al confeti de T1-04.

## Pasos guiados
1. Haz los componentes con datos falsos.
2. Anima los números contando hacia arriba (con `requestAnimationFrame`).
3. Añade un botón "Copiar resultado" que copie un texto para compartir, por ejemplo: `Pocket Chaos · Ronda 12 · Mejor tiro 4 820 · Semilla ABC123`.

## Criterios de aceptación
- [ ] Las animaciones se pueden saltar con un clic o con Espacio.
- [ ] Con `prefers-reduced-motion`, los números aparecen directamente.
