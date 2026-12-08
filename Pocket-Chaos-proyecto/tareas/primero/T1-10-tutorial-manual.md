# T1-10 · Tutorial y manual de usuario

| Campo | Valor |
|---|---|
| Nivel | 1º (se recomienda pareja) |
| Hito | H8 (el manual se puede empezar antes) |
| Tamaño | M |
| Mentor | Responsable de T2-09 |
| Requisitos | RF-29, HU-26 |
| Asignado a | |

## ¿Qué vas a hacer?
Conseguir que alguien que nunca ha jugado entienda el juego en 2 minutos.

## Entregables
1. **Manual** (`docs/manual.md` y una pantalla "Cómo jugar" en el menú): controles, cómo se puntúa (con 3 ejemplos ilustrados), qué son las monedas, las Fichas, las cartas, los amuletos y las bolas especiales, y los jefes.
2. **Tutorial jugable:** una ronda guiada con mensajes paso a paso:
   1. "Mueve el ratón para apuntar".
   2. "Mantén pulsado y suelta para tirar".
   3. "Mete la bola 1"; luego "Ahora la 2: ¡racha!".
   4. "Intenta meter dos bolas a la vez".
   5. "Elige una carta".
   - Cada paso espera a que se cumpla la acción. Se puede saltar.
3. Una mesa preparada (un rack especial fácil) para el tutorial.

## Pasos guiados
1. Juega tú (o mira jugar) y apunta todo lo que confunde.
2. Escribe el manual en frases cortas.
3. Implementa el tutorial como una lista de pasos `{ mensaje, condición }` que escucha el bus de eventos (tu mentor te ayuda).
4. **Playtest:** 3 personas que no conozcan el juego. Anota dónde se atascan y corrige.

## Criterios de aceptación
- [ ] 3 de 3 personas nuevas completan el tutorial sin ayuda.
- [ ] El tutorial se ofrece solo la primera vez, y se puede repetir desde el menú.
