# T1-11 · Accesibilidad y revisión de contraste

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H8 (se puede revisar desde H2) |
| Tamaño | S |
| Mentor | Responsable de T2-20 |
| Requisitos | RNF-08, RNF-09, HU-28 |
| Asignado a | |

## ¿Qué vas a hacer?
Ser la persona que comprueba que el juego lo puede jugar **todo el mundo**.

## Lista de comprobación
- [ ] Contraste de todos los textos del HUD y los menús de al menos 4,5:1 (WebAIM Contrast Checker).
- [ ] Nada se distingue solo por el color: rarezas, bolas especiales, faltas, jefes. Revísalo con un simulador de daltonismo (DevTools → Rendering → Emulate vision deficiencies).
- [ ] `prefers-reduced-motion` desactiva la cámara cinemática, el temblor y el confeti intenso.
- [ ] No hay destellos de más de 3 por segundo.
- [ ] Todos los menús se usan con teclado y tienen foco visible.
- [ ] Los botones tienen texto o `aria-label`.
- [ ] Hay subtítulos o texto para los sonidos importantes (falta, "¡Casi!").
- [ ] Tamaño de letra mínimo de 14 px. Hay una opción de "texto grande".

## Entregables
- Informe `docs/accesibilidad.md` con capturas, problemas encontrados y estado.
- Issues abiertos para cada problema (y arreglos tú mismo en los que sean sencillos, como CSS o etiquetas).

## Criterios de aceptación
- [ ] La lista está completa y cada fallo tiene su issue.
- [ ] Lighthouse da una puntuación de accesibilidad de 90 o más en los menús.
