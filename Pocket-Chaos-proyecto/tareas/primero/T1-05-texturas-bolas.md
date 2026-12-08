# T1-05 · Texturas procedurales de bolas

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H2 |
| Tamaño | S |
| Mentor | Responsable de T2-06 |
| Requisitos | RNF-08 |
| Asignado a | |

## ¿Qué vas a hacer?
Generar **por código** la textura de cada bola (color, franja y número) en lugar de usar imágenes. Así no hay problemas de licencias y se ve nítido.

## Pasos guiados
1. Crea `render/ballTexture.ts` con una función `createBallTexture(numero, opciones) → HTMLCanvasElement`.
2. El canvas es un rectángulo 2:1 (por ejemplo, 512×256), porque se envuelve en la esfera (proyección *equirectangular*).
3. Las bolas 1–8 son lisas: todo de color con un círculo blanco y el número. Las bolas 9–15 son rayadas: blancas con una franja horizontal central de color.
4. Dibuja el número **dos veces** (en ambos lados) para que se vea siempre.
5. Usa los colores estándar (1 amarillo, 2 azul, 3 rojo, 4 morado, 5 naranja, 6 verde, 7 granate, 8 negro).
6. Añade una variante para las **bolas especiales**: un patrón o icono además del color (por ejemplo, rayos para la Explosiva). Nunca se distinguen solo por el color.
7. Página `/dev/bolas` que muestre las 16 bolas girando.

## Criterios de aceptación
- [ ] El número se lee en todas las bolas, también desde la vista cenital.
- [ ] El número no se deforma en los polos (si se deforma, colócalo en el ecuador).
- [ ] Las 8 bolas especiales se distinguen en escala de grises.
