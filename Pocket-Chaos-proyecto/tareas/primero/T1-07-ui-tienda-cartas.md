# T1-07 · Pantallas de tienda y cartas

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H5 |
| Tamaño | M |
| Mentor | Responsable de T2-14 |
| Depende de | T1-06 (catálogo), o datos falsos para empezar |
| Requisitos | RF-10, RF-12, RF-25, HU-15, HU-17 |
| Asignado a | |

## Pantallas
1. **Elegir carta** (tras ganar una ronda): 3 cartas grandes con icono, nombre y descripción. Se hace clic en una y se confirma.
2. **Tienda:** 2 bolas especiales y 1 amuleto, con precio, saldo de monedas, botón de sorteo (con su coste), inventario de amuletos equipados (3 ranuras, con la opción de vender o sustituir) y el botón "Siguiente ronda".
3. **Tienda de Fichas** (en el menú principal): cosméticos y amuletos desbloqueables con Fichas.

## Pasos guiados
1. Diseña la "carta" como un componente reutilizable `<AbilityCard entry={...} />`, con el borde y la etiqueta de rareza (no solo color: añade texto y forma).
2. Haz las pantallas con datos falsos.
3. Los botones de compra se desactivan si no hay saldo, con un aviso "Te faltan X monedas".
4. Pide al mentor la API del motor (`buy`, `reroll`, `chooseCard`) y conéctala.
5. Añade animaciones pequeñas: la carta se gira al aparecer y las monedas bajan al comprar.

## Criterios de aceptación
- [ ] No se puede comprar sin saldo (UI y test).
- [ ] La rareza se distingue en escala de grises.
- [ ] Se puede usar entera con el teclado.
